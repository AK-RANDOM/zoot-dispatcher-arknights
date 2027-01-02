import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { canonicalPackageJson, dataSha256 } from '../../src/shared/data-package/dataPackageJson.ts'

export const PRODUCER_FILES = [
  'src/shared/operators/operator.ts',
  'src/shared/operators/operatorIndex.ts',
  'src/shared/operators/operatorData.ts',
  'src/shared/operators/operatorAssets.ts',
  'src/shared/data-pipeline/operatorDataPipeline.ts',
  'src/shared/operators/acquisitionMetadata.ts',
  'src/shared/operators/operatorMetadata.ts',
  'src/shared/operators/releaseMetadata.ts',
  'src/shared/operators/releaseEventNames.ts',
  'src/shared/operators/raceMetadata.ts',
  'src/shared/operators/genderMetadata.ts',
  'src/shared/operators/bundledOperatorGenders.ts',
  'src/shared/artwork/skinMetadata.ts',
  'src/shared/garrison/garrisonEventCatalog.ts',
  'src/shared/garrison/garrisonEventHelper.ts',
  'src/shared/garrison/loadGarrisonEvents.ts',
  'src/shared/operators/gameLocalization.ts',
  'src/shared/data-pipeline/dataCorrections.ts',
  'src/shared/data-package/dataPackage.ts',
  'src/shared/data-package/dataPackageJson.ts',
  'src/shared/data-package/dataPackageFormat.ts',
  'src/shared/data-package/dataPackageValidation.ts',
  'src/shared/data-package/dataPackageValidationNode.ts',
  'src/shared/data-pipeline/dataPackageInputs.ts',
  'src/shared/data-pipeline/dataPackageProducer.ts',
].sort()

export async function producerSourceInventory(projectRoot: string) {
  return Promise.all(
    PRODUCER_FILES.map(async (path) => ({
      path,
      sha256: dataSha256(await readFile(join(projectRoot, path))),
    })),
  )
}

export async function producerSourceFingerprint(projectRoot: string) {
  return dataSha256(canonicalPackageJson(await producerSourceInventory(projectRoot)))
}
