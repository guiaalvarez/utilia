export interface ExtractedXmlFile {
  name: string;
  buffer: ArrayBuffer;
}

export interface ZipExtractionResult {
  files: ExtractedXmlFile[];
  warnings: string[];
}

export const MAX_ZIP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB compactado
export const MAX_XML_SINGLE_BYTES = 5 * 1024 * 1024; // 5 MB por XML
export const MAX_XML_BATCH_BYTES = 40 * 1024 * 1024; // 40 MB descompactados
const MAX_COMPRESSION_RATIO = 250; // Bloqueia arquivos artificiais (zip-bomb) antes de inflar

/**
 * Descompacta arquivos .xml de dentro de um .zip 100% localmente no navegador,
 * validando quantidade, tamanho original declarado e taxa de compressão no cabeçalho
 * ANTES de inflar cada entrada em memória (proteção contra zip-bomb).
 */
export async function extractXmlsFromZip(
  zipFile: File,
  remainingSlots: number,
  currentBatchBytes = 0,
): Promise<ZipExtractionResult> {
  const warnings: string[] = [];

  if (zipFile.size > MAX_ZIP_FILE_BYTES) {
    return {
      files: [],
      warnings: [`O arquivo ZIP "${zipFile.name}" ultrapassa o limite de 25 MB.`],
    };
  }

  if (remainingSlots <= 0) {
    return {
      files: [],
      warnings: ['Limite máximo de 200 arquivos XML por lote atingido.'],
    };
  }

  const { unzipSync } = await import('fflate');
  const rawBuffer = await zipFile.arrayBuffer();

  let preFilteredCount = 0;
  let preFilteredBytes = currentBatchBytes;
  let limitSlotWarned = false;
  let limitBatchWarned = false;
  let xmlHeaderSeen = 0;

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(rawBuffer), {
      filter(file) {
        const lower = file.name.toLowerCase();
        if (lower.startsWith('__macosx/') || lower.includes('/__macosx/')) return false;
        if (lower.endsWith('/')) return false;
        if (!lower.endsWith('.xml')) return false;

        xmlHeaderSeen++;

        if (preFilteredCount >= remainingSlots) {
          if (!limitSlotWarned) {
            warnings.push(
              `Limite de 200 XMLs por lote atingido ao ler "${zipFile.name}". Os arquivos excedentes não foram descompactados.`,
            );
            limitSlotWarned = true;
          }
          return false;
        }

        const declaredSize = file.originalSize ?? 0;
        const compressedSize = file.size ?? 0;

        if (declaredSize > MAX_XML_SINGLE_BYTES) {
          warnings.push(`"${file.name}" em "${zipFile.name}" excede 5 MB e não foi descompactado.`);
          return false;
        }

        if (compressedSize > 0 && declaredSize / compressedSize > MAX_COMPRESSION_RATIO) {
          warnings.push(
            `"${file.name}" em "${zipFile.name}" foi bloqueado por taxa de compressão anômala (proteção zip-bomb).`,
          );
          return false;
        }

        if (preFilteredBytes + declaredSize > MAX_XML_BATCH_BYTES) {
          if (!limitBatchWarned) {
            warnings.push(
              `Limite total de 40 MB descompactados atingido em "${zipFile.name}". Os arquivos excedentes não foram descompactados.`,
            );
            limitBatchWarned = true;
          }
          return false;
        }

        preFilteredCount++;
        preFilteredBytes += declaredSize;
        return true;
      },
    });
  } catch {
    return {
      files: [],
      warnings: [
        `Não foi possível descompactar "${zipFile.name}". Verifique se o ZIP é válido e não possui senha.`,
      ],
    };
  }

  const entryNames = Object.keys(entries).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (xmlHeaderSeen === 0) {
    return {
      files: [],
      warnings: [`Nenhum arquivo .xml encontrado dentro de "${zipFile.name}".`],
    };
  }

  // Segunda linha de defesa sobre o tamanho real inflado (caso cabeçalho tenha mentido)
  const files: ExtractedXmlFile[] = [];
  let actualBytes = currentBatchBytes;

  for (const name of entryNames) {
    if (files.length >= remainingSlots) break;
    const bytes = entries[name];
    if (!bytes || bytes.byteLength === 0) continue;

    if (bytes.byteLength > MAX_XML_SINGLE_BYTES) {
      warnings.push(`"${name}" dentro de "${zipFile.name}" excedeu 5 MB reais e foi ignorado.`);
      continue;
    }

    if (actualBytes + bytes.byteLength > MAX_XML_BATCH_BYTES) {
      if (!limitBatchWarned) {
        warnings.push(
          `Limite total de 40 MB descompactados atingido em "${zipFile.name}". Processe em lotes menores.`,
        );
        limitBatchWarned = true;
      }
      break;
    }

    actualBytes += bytes.byteLength;
    const cleanName = name.split('/').pop() || name;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    files.push({ name: cleanName, buffer: copy.buffer });
  }

  return { files, warnings };
}
