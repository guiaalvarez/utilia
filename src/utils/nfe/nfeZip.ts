import { PROCESSING_LIMITS } from '../processingLimits';

export interface ExtractedXmlFile {
  name: string;
  buffer: ArrayBuffer;
}

export interface ZipExtractionResult {
  files: ExtractedXmlFile[];
  warnings: string[];
}

export const MAX_ZIP_FILE_BYTES = PROCESSING_LIMITS.xmlNfe.maxZipBytes; // 25 MB compactado
export const MAX_XML_SINGLE_BYTES = PROCESSING_LIMITS.xmlNfe.maxFileBytes; // 5 MB por XML
export const MAX_XML_BATCH_BYTES = PROCESSING_LIMITS.xmlNfe.maxTotalBytes; // 40 MB descompactados
const MAX_COMPRESSION_RATIO = 250; // Bloqueia arquivos artificiais (zip-bomb) antes de inflar

/**
 * Descompacta arquivos .xml de dentro de um ArrayBuffer .zip 100% localmente,
 * validando quantidade, tamanho original declarado e taxa de compressão no cabeçalho
 * ANTES de inflar cada entrada em memória (proteção contra zip-bomb).
 * Independente de DOM — roda tanto em Web Worker quanto na thread principal.
 */
export async function extractXmlsFromZipBuffer(
  zipName: string,
  rawBuffer: ArrayBuffer,
  remainingSlots: number,
  currentBatchBytes = 0,
): Promise<ZipExtractionResult> {
  const warnings: string[] = [];

  if (rawBuffer.byteLength === 0) {
    return {
      files: [],
      warnings: [`O arquivo ZIP "${zipName}" está vazio ou corrompido.`],
    };
  }

  if (rawBuffer.byteLength > MAX_ZIP_FILE_BYTES) {
    return {
      files: [],
      warnings: [`O arquivo ZIP "${zipName}" ultrapassa o limite de 25 MB.`],
    };
  }

  if (remainingSlots <= 0) {
    return {
      files: [],
      warnings: [`Limite máximo de ${PROCESSING_LIMITS.xmlNfe.maxFiles} arquivos XML por lote atingido.`],
    };
  }

  const { unzipSync } = await import('fflate');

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
              `Limite de ${PROCESSING_LIMITS.xmlNfe.maxFiles} XMLs por lote atingido ao ler "${zipName}". Os arquivos excedentes não foram descompactados.`,
            );
            limitSlotWarned = true;
          }
          return false;
        }

        const declaredSize = file.originalSize ?? 0;
        const compressedSize = file.size ?? 0;

        if (declaredSize > MAX_XML_SINGLE_BYTES) {
          warnings.push(`"${file.name}" em "${zipName}" excede 5 MB e não foi descompactado.`);
          return false;
        }

        if (compressedSize > 0 && declaredSize / compressedSize > MAX_COMPRESSION_RATIO) {
          warnings.push(
            `"${file.name}" em "${zipName}" foi bloqueado por taxa de compressão anômala (proteção zip-bomb).`,
          );
          return false;
        }

        if (preFilteredBytes + declaredSize > MAX_XML_BATCH_BYTES) {
          if (!limitBatchWarned) {
            warnings.push(
              `Limite total de 40 MB descompactados atingido em "${zipName}". Os arquivos excedentes não foram descompactados.`,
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
        `Não foi possível descompactar "${zipName}". Verifique se o ZIP é válido e não possui senha.`,
      ],
    };
  }

  const entryNames = Object.keys(entries).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (xmlHeaderSeen === 0) {
    return {
      files: [],
      warnings: [`Nenhum arquivo .xml encontrado dentro de "${zipName}".`],
    };
  }

  // Segunda linha de defesa sobre o tamanho real inflado (caso cabeçalho tenha mentido)
  const files: ExtractedXmlFile[] = [];
  let actualBytes = currentBatchBytes;

  for (const name of entryNames) {
    if (files.length >= remainingSlots) break;
    const bytes = entries[name];
    if (!bytes || bytes.byteLength === 0) {
      warnings.push(`"${name}" dentro de "${zipName}" está vazio e foi ignorado.`);
      continue;
    }

    if (bytes.byteLength > MAX_XML_SINGLE_BYTES) {
      warnings.push(`"${name}" dentro de "${zipName}" excedeu 5 MB reais e foi ignorado.`);
      continue;
    }

    if (actualBytes + bytes.byteLength > MAX_XML_BATCH_BYTES) {
      if (!limitBatchWarned) {
        warnings.push(
          `Limite total de 40 MB descompactados atingido em "${zipName}". Processe em lotes menores.`,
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

export async function extractXmlsFromZip(
  zipFile: File,
  remainingSlots: number,
  currentBatchBytes = 0,
): Promise<ZipExtractionResult> {
  if (zipFile.size > MAX_ZIP_FILE_BYTES) {
    return {
      files: [],
      warnings: [`O arquivo ZIP "${zipFile.name}" ultrapassa o limite de 25 MB.`],
    };
  }
  const rawBuffer = await zipFile.arrayBuffer();
  return extractXmlsFromZipBuffer(zipFile.name, rawBuffer, remainingSlots, currentBatchBytes);
}
