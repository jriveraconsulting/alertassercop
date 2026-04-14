/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Calendar, Building2, User, Hash, Download, Edit2, ExternalLink, MessageCircle } from "lucide-react";
import { SercopProcess } from "../types";
import { format, parseISO, isPast } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "./ui/button";
import { generateICS, downloadICS, generateGoogleCalendarLink, generateWhatsAppLink } from "../lib/calendar";

interface Props {
  process: SercopProcess;
  onEdit: (process: SercopProcess) => void;
}

export function ProcessCard({ process, onEdit }: Props) {
  const handleDownload = () => {
    const ics = generateICS(process.schedule, process.code);
    downloadICS(ics, `cronograma-${process.code}.ics`);
  };

  return (
    <Card className="overflow-hidden bg-card border-border rounded-none group hover:border-primary/50 transition-all duration-300">
      <CardHeader className="bg-secondary/30 pb-4 border-b border-border">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Hash className="w-3 h-3 gold-dim-text" />
              <span className="font-mono font-bold text-sm gold-text tracking-tighter">{process.code}</span>
            </div>
            <CardTitle className="text-xl font-serif font-medium text-foreground">
              {process.entityName}
            </CardTitle>
          </div>
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" onClick={() => onEdit(process)} className="gold-dim-text hover:gold-text hover:bg-transparent">
              <Edit2 className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={handleDownload} className="gold-dim-text hover:gold-text hover:bg-transparent" title="Descargar .ics">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest gold-dim-text font-semibold">
          <User className="w-3 h-3" />
          <span>{process.providerName}</span>
        </div>
        
        <div className="space-y-4">
          <p className="text-[10px] font-bold gold-dim-text uppercase tracking-[2px] flex items-center gap-2">
            <Calendar className="w-3 h-3" /> Cronograma Completo
          </p>
          <div className="space-y-3">
            {process.schedule.map((event) => {
              const date = parseISO(event.date);
              const past = isPast(date);
              const googleUrl = generateGoogleCalendarLink(event, process.code);
              const whatsappUrl = generateWhatsAppLink(event, process.code, process.entityName);
              
              return (
                <div key={event.id} className="flex justify-between items-center text-sm group/item border-b border-border/30 pb-2 last:border-0">
                  <div className="flex flex-col flex-1">
                    <span className={past ? "text-muted-foreground/50 line-through text-xs" : "font-medium text-foreground"}>
                      {event.title}
                    </span>
                    <span className="text-[10px] font-mono gold-dim-text mt-0.5">
                      {format(date, "dd MMM, yyyy · HH:mm", { locale: es })}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {!past && (
                      <>
                        <a 
                          href={googleUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="gold-dim-text hover:gold-text transition-colors"
                          title="Agregar a Google Calendar"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a 
                          href={whatsappUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-green-600/70 hover:text-green-500 transition-colors"
                          title="Enviar recordatorio por WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}
                    {past ? (
                      <Badge variant="secondary" className="text-[9px] uppercase tracking-tighter bg-muted/20 text-muted-foreground border-none">Vencido</Badge>
                    ) : (
                      <div className="relative">
                        <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_#4caf50]" />
                        <Badge variant="outline" className="text-[9px] uppercase tracking-tighter border-primary/30 gold-text bg-primary/5">Activo</Badge>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
