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

/**
 * Descompacta arquivos .xml de dentro de um .zip 100% localmente no navegador,
 * usando fflate carregado sob demanda e aplicando limites contra zip-bomb.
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

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(rawBuffer), {
      filter(file) {
        const lower = file.name.toLowerCase();
        if (lower.startsWith('__macosx/') || lower.includes('/__macosx/')) return false;
        if (lower.endsWith('/')) return false;
        return lower.endsWith('.xml');
      },
    });
  } catch {
    return {
      files: [],
      warnings: [`Não foi possível descompactar "${zipFile.name}". Verifique se o ZIP é válido e não possui senha.`],
    };
  }

  const entryNames = Object.keys(entries).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (entryNames.length === 0) {
    return {
      files: [],
      warnings: [`Nenhum arquivo .xml encontrado dentro de "${zipFile.name}".`],
    };
  }

  const files: ExtractedXmlFile[] = [];
  let accumulatedBytes = currentBatchBytes;

  for (const name of entryNames) {
    if (files.length >= remainingSlots) {
      warnings.push(
        `Limite de 200 XMLs por lote atingido ao ler "${zipFile.name}". Os arquivos excedentes foram ignorados.`,
      );
      break;
    }

    const bytes = entries[name];
    if (!bytes || bytes.byteLength === 0) continue;

    if (bytes.byteLength > MAX_XML_SINGLE_BYTES) {
      warnings.push(`"${name}" dentro de "${zipFile.name}" excede 5 MB e foi ignorado.`);
      continue;
    }

    if (accumulatedBytes + bytes.byteLength > MAX_XML_BATCH_BYTES) {
      warnings.push(
        `Limite total de 40 MB descompactados atingido em "${zipFile.name}". Processe em lotes menores.`,
      );
      break;
    }

    accumulatedBytes += bytes.byteLength;
    const cleanName = name.split('/').pop() || name;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    files.push({ name: cleanName, buffer: copy.buffer });
  }

  return { files, warnings };
}
