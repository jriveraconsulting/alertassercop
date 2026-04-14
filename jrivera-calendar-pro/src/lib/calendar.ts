/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { SercopEvent } from "../types";

export function generateICS(events: SercopEvent[], processCode: string): string {
  let icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sercop Calendar Pro//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH"
  ];

  events.forEach((event) => {
    const date = parseISO(event.date);
    const start = format(date, "yyyyMMdd'T'HHmmss");
    // Default duration 1 hour
    const end = format(new Date(date.getTime() + 60 * 60 * 1000), "yyyyMMdd'T'HHmmss");

    icsContent.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@sercop-calendar-pro`,
      `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss'Z'")}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:[${processCode}] ${event.title}`,
      `DESCRIPTION:${event.description || ""}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Recordatorio de proceso Sercop",
      "TRIGGER:-PT1H", // 1 hour before
      "END:VALARM",
      "END:VEVENT"
    );
  });

  icsContent.push("END:VCALENDAR");
  return icsContent.join("\r\n");
}

export function downloadICS(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = window.URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function generateGoogleCalendarLink(event: SercopEvent, processCode: string): string {
  const date = parseISO(event.date);
  const start = format(date, "yyyyMMdd'T'HHmmss");
  const end = format(new Date(date.getTime() + 60 * 60 * 1000), "yyyyMMdd'T'HHmmss");
  
  const text = encodeURIComponent(`[${processCode}] ${event.title}`);
  const details = encodeURIComponent(event.description || "");
  const dates = `${start}/${end}`;
  
  return `https://www.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}&details=${details}`;
}

export function generateWhatsAppLink(event: SercopEvent, processCode: string, entityName: string): string {
  const date = parseISO(event.date);
  const dateStr = format(date, "dd/MM/yyyy 'a las' HH:mm", { locale: es });
  
  const message = `*Recordatorio Sercop Pro*\n\n📌 *Proceso:* ${processCode}\n🏢 *Entidad:* ${entityName}\n🔔 *Evento:* ${event.title}\n⏰ *Fecha/Hora:* ${dateStr}\n\n_Enviado desde Sercop Calendar Pro_`;
  
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
