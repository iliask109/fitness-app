import { ChangeEvent, useRef, useState } from 'react';
import { useAuth } from '../lib/auth';
import { downloadBackup, lastBackupDate, parseBackup, restoreBackup, BackupFile } from '../lib/backup';
import { isLocal } from '../lib/supabase';
import { formatDate } from '../lib/utils';
import { tr } from '../lib/i18n';
import ConfirmInline from './ConfirmInline';

/** Settings: save all data to a file, and restore it (also how data moves from the cloud to the phone). */
/** `restoreOnly`: just the restore button (the first-time questionnaire, before there is anything to back up). */
export default function BackupCard({ restoreOnly }: { restoreOnly?: boolean }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [last, setLast] = useState(lastBackupDate);
  const file = useRef<HTMLInputElement>(null);

  async function backup() {
    if (!user) return;
    setBusy(true); setMsg(null);
    try {
      const r = await downloadBackup(user.id);
      setLast(lastBackupDate());
      setMsg({ ok: true, text: tr(`✓ הגיבוי ירד לטלפון (${r.workouts} אימונים). שמור את הקובץ במקום בטוח, למשל בגוגל דרייב או במייל לעצמך.`, `✓ Backup downloaded (${r.workouts} workouts). Keep the file somewhere safe, e.g. Google Drive or an email to yourself.`) });
    } catch (e) {
      setMsg({ ok: false, text: tr('הגיבוי נכשל: ', 'Backup failed: ') + (e as Error).message });
    } finally { setBusy(false); }
  }

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg(null);
    try { setPending(parseBackup(await f.text())); }
    catch { setMsg({ ok: false, text: tr('הקובץ הזה הוא לא גיבוי של FitLogix.', 'This file is not a FitLogix backup.') }); }
  }

  async function restore() {
    if (!user || !pending) return;
    setBusy(true);
    try {
      await restoreBackup(user.id, pending);
      setPending(null);
      setMsg({ ok: true, text: tr('✓ הנתונים שוחזרו. האפליקציה נטענת מחדש…', '✓ Data restored. Reloading the app…') });
      setTimeout(() => { window.location.hash = '#/'; window.location.reload(); }, 1200);
    } catch (e) {
      setMsg({ ok: false, text: tr('השחזור נכשל: ', 'Restore failed: ') + (e as Error).message });
      setBusy(false);
    }
  }

  const workouts = pending?.tables.workouts?.length ?? 0;
  return (
    <div className="card stack tight" id="backup">
      <h3>💾 {restoreOnly ? tr('יש לך גיבוי?', 'Have a backup?') : tr('גיבוי נתונים', 'Data backup')}</h3>
      {restoreOnly ? <p className="muted small" style={{ margin: 0 }}>{tr('אפשר לשחזר ממנו את כל הנתונים במקום למלא את השאלון.', 'You can restore all your data from it instead of filling in the questionnaire.')}</p> : <><p className="muted small" style={{ margin: 0 }}>
        {isLocal
          ? tr('הנתונים נשמרים רק בטלפון הזה. כדאי להוריד גיבוי פעם בשבוע: אם הדפדפן יימחק או תחליף טלפון, אפשר לשחזר ממנו.', 'Your data is kept only on this phone. Download a backup once a week: if the browser data is cleared or you change phones, you can restore from it.')
          : tr('כל האימונים, התוכניות, השקילות והפרופיל בקובץ אחד, שאפשר לשחזר ממנו.', 'All your workouts, programs, weigh-ins and profile in one file you can restore from.')}
      </p>
      <span className="small">{tr('גיבוי אחרון במכשיר הזה:', 'Last backup on this device:')} <strong>{last ? formatDate(last, { day: 'numeric', month: 'long', year: 'numeric' }) : tr('עוד לא', 'not yet')}</strong></span>
      <button className="btn primary" disabled={busy} onClick={backup}>⬇️ {tr('הורדת גיבוי לקובץ', 'Download a backup')}</button></>}
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={pick} aria-label={tr('קובץ גיבוי', 'Backup file')} />
      {pending ? (
        <ConfirmInline danger={isLocal}
          message={tr(`לשחזר את הגיבוי מ-${formatDate(pending.exported_at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })} (${workouts} אימונים)?`, `Restore the backup from ${formatDate(pending.exported_at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })} (${workouts} workouts)?`)
            + (isLocal ? tr(' הנתונים שכרגע בטלפון יוחלפו בנתונים מהגיבוי.', ' The data now on this phone will be replaced by the backup.') : '')}
          confirmLabel={tr('כן, לשחזר', 'Yes, restore')} busy={busy} onConfirm={restore} onCancel={() => setPending(null)} />
      ) : (
        <button className="btn" disabled={busy} onClick={() => file.current?.click()}>⬆️ {tr('שחזור מקובץ גיבוי', 'Restore from a backup file')}</button>
      )}
      {msg && <p className={msg.ok ? 'good small' : 'notice'} role={msg.ok ? 'status' : 'alert'} style={{ margin: 0 }}>{msg.text}</p>}
    </div>
  );
}
