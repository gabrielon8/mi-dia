import { useState } from 'react';
import { countdown, removeCountdown, setCountdown } from '../model/vida';
import type { Doc } from '../model/types';

const noon = (d: string) => new Date(`${d}T12:00:00`).getTime();
export const daysTo = (date: string, today: string) => Math.round((noon(date) - noon(today)) / 86400000);

/** Los días que faltan para un evento, en grande. */
export function Cuenta({ doc, date: today }: { doc: Doc; date: string }) {
  const c = countdown(doc);
  const [form, setForm] = useState<{ title: string; date: string } | null>(null);
  if (form) {
    return (
      <form className="midia-cuenta edit" onSubmit={(e) => { e.preventDefault(); if (form.title.trim() && form.date) { setCountdown(form.title, form.date); setForm(null); } }}>
        <input autoFocus value={form.title} placeholder="¿Qué esperas? «Vacaciones», «Carrera»…" aria-label="Evento" onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input type="date" value={form.date} min={today} aria-label="Fecha" onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <div className="midia-chips">
          <button className="primary" type="submit" disabled={!form.title.trim() || !form.date}>Guardar</button>
          <button className="link" type="button" onClick={() => setForm(null)}>Cancelar</button>
          {c && <button className="link" type="button" onClick={() => { removeCountdown(); setForm(null); }}>Quitar</button>}
        </div>
      </form>
    );
  }
  if (!c) return <button className="link" onClick={() => setForm({ title: '', date: '' })}>⏳ + Cuenta atrás</button>;
  const n = daysTo(c.date, today);
  return (
    <button className="midia-cuenta" onClick={() => setForm({ ...c })} title="Cambiar la cuenta atrás">
      <b>{n > 0 ? n : n === 0 ? '¡Hoy!' : '✓'}</b>
      {n > 0 && <small>{n === 1 ? 'día para' : 'días para'}</small>}
      <span>{c.title}</span>
      <small>{new Date(noon(c.date)).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small>
    </button>
  );
}
