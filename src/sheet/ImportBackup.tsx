import { useRef, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { Upload } from 'lucide-react'
import { characterName } from '../catalog/character-names'
import { titleCase } from '../catalog/editorial-names'
import { maxBackupBytes, readCharacterBackup } from '../export/backup'
import type { BackupFailure, ImportedCharacter } from '../export/backup'
import { useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'

export function ImportBackup({ replace, onImport }: { replace: boolean; onImport: (backup: ImportedCharacter) => boolean }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [filename, setFilename] = useState('')
  const [selected, setSelected] = useState<ImportedCharacter>()
  const [error, setError] = useState<BackupFailure | 'read' | 'storage'>()
  const request = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const errors = {
    size: t('O arquivo ultrapassa 1 MB. Escolha um JSON exportado pela ficha.', 'The file exceeds 1 MB. Choose a JSON file exported by the sheet.'),
    json: t('O JSON está incompleto ou ilegível. Baixe outra cópia da ficha.', 'The JSON is incomplete or unreadable. Download another copy of the sheet.'),
    format: t('Escolha um arquivo JSON exportado pela ficha de Vagabond.', 'Choose a JSON file exported by the Vagabond sheet.'),
    version: t('Esta versão da ficha ou das regras não é compatível. Use uma cópia do Alpha 4.', 'This character or rules version is unsupported. Use an Alpha 4 backup.'),
    data: t('O arquivo tem dados incompletos ou inválidos. Exporte uma nova cópia da ficha de origem.', 'The file has incomplete or invalid data. Export a fresh copy from the original sheet.'),
    choices: t('A ficha do arquivo tem escolhas inválidas. Revise as pendências na ficha de origem e exporte novamente.', 'The backup has invalid choices. Review the original character’s outstanding choices and export it again.'),
    read: t('O navegador não conseguiu ler o arquivo. Escolha-o novamente.', 'The browser could not read the file. Select it again.'),
    storage: t('O navegador não conseguiu salvar a nova ficha. Libere o armazenamento local e tente de novo.', 'The browser could not save the new sheet. Enable local storage and try again.'),
  }
  const title = t('Importar ficha', 'Import sheet')
  const changeFile = async (file: File | undefined) => {
    const active = ++request.current
    setFilename(file?.name ?? '')
    setSelected(undefined)
    setError(undefined)
    setLoading(false)
    if (!file) return
    if (file.size > maxBackupBytes) {
      setError('size')
      return
    }
    setLoading(true)
    try {
      const contents = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      if (request.current !== active) return
      const result = readCharacterBackup(contents)
      if ('error' in result) setError(result.error)
      else setSelected(result.backup)
    } catch {
      if (request.current === active) setError('read')
    } finally {
      if (request.current === active) setLoading(false)
    }
  }
  const close = () => {
    request.current += 1
    setOpen(false)
    setLoading(false)
    setFilename('')
    setSelected(undefined)
    setError(undefined)
  }
  const confirm = () => {
    if (!selected) return
    if (onImport(selected)) close()
    else setError('storage')
  }
  const gender = selected?.state.gender ?? 'masculine'
  const { ancestry, heroClass, level } = selected?.character ?? {}
  return <>
    <button type="button" className="draft-import" aria-label={title} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Upload size={16} aria-hidden="true" /><span>{t('Importar', 'Import')}</span>
    </button>
    <PlayDialog title={title} open={open} onClose={close} footer={<>
      <Button onClick={close}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!selected || loading} onClick={confirm}>
        {replace ? t('Substituir ficha', 'Replace sheet') : t('Confirmar importação', 'Confirm import')}
      </Button>
    </>}>
      <div className="backup-fields">
        <div className="backup-file">
          <input ref={input} hidden type="file" accept=".json,application/json"
            aria-label={t('Arquivo JSON da ficha', 'Character JSON file')} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void changeFile(file)
          }} />
          <Button type="button" variant="outlined" onClick={() => input.current?.click()}>{t('Selecionar arquivo JSON', 'Choose JSON file')}</Button>
          {filename && <span className="quiet">{filename}</span>}
        </div>
        {loading && <p role="status">{t('Lendo a ficha…', 'Reading the sheet…')}</p>}
        {error && <Alert severity="error">{errors[error]}</Alert>}
        {selected && ancestry && heroClass && <>
          <dl className="reference-facts backup-preview">
            <div><dt>{t('Nome', 'Name')}</dt><dd>{selected.state.name.trim() || t('Sem nome', 'Unnamed')}</dd></div>
            <div><dt>{t('Ancestralidade', 'Ancestry')}</dt><dd>{titleCase(characterName(ancestry, gender, english))}</dd></div>
            <div><dt>{t('Classe', 'Class')}</dt><dd>{titleCase(characterName(heroClass, gender, english))}</dd></div>
            <div><dt>{t('Nível', 'Level')}</dt><dd>{level}</dd></div>
          </dl>
          {selected.legacy && <p className="quiet">{t('Cópia no formato anterior. A restauração usa as escolhas e os registros presentes no arquivo.',
            'This is an older backup. Restoration uses the choices and records present in the file.')}</p>}
          {replace && <p>{t('Ao confirmar, você substitui a ficha atual neste navegador.', 'Confirming replaces the current character in this browser.')}</p>}
        </>}
      </div>
    </PlayDialog>
  </>
}
