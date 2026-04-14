/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Calendar as CalendarIcon, LayoutDashboard, Settings, Search, Bell, Plus } from "lucide-react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { ScrollArea } from "./components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "./components/ui/dialog";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import { ScheduleExtractor } from "./components/ScheduleExtractor";
import { ProcessCard } from "./components/ProcessCard";
import { SercopProcess, ExtractedSchedule, SercopEvent } from "./types";
import { motion, AnimatePresence } from "motion/react";
import { format, parseISO, isPast, addDays } from "date-fns";
import { es } from "date-fns/locale";

export default function App() {
  const [processes, setProcesses] = useState<SercopProcess[]>(() => {
    const saved = localStorage.getItem("sercop_processes");
    return saved ? JSON.parse(saved) : [];
  });
  const [isAdding, setIsAdding] = useState(false);
  const [processToEdit, setProcessToEdit] = useState<SercopProcess | null>(null);
  const [newProcess, setNewProcess] = useState({
    code: "",
    providerName: "",
    entityName: "",
  });
  const [extractedEvents, setExtractedEvents] = useState<SercopEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifiedEvents, setNotifiedEvents] = useState<Set<string>>(new Set());

  useEffect(() => {
    localStorage.setItem("sercop_processes", JSON.stringify(processes));
  }, [processes]);

  // Notification Service
  useEffect(() => {
    const checkDeadlines = () => {
      const now = new Date();
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

      processes.forEach(process => {
        process.schedule.forEach(event => {
          const eventDate = parseISO(event.date);
          
          // If event is in the next hour and hasn't been notified yet
          if (eventDate > now && eventDate <= oneHourFromNow && !notifiedEvents.has(event.id)) {
            const message = `¡Atención! El evento "${event.title}" del proceso ${process.code} vence en menos de una hora (${format(eventDate, "HH:mm")}).`;
            
            // Toast notification
            toast.warning(message, {
              duration: 10000,
              description: process.entityName
            });

            // Browser notification if permitted
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("Alerta Sercop Pro", {
                body: message,
                icon: "/favicon.ico"
              });
            }

            setNotifiedEvents(prev => new Set(prev).add(event.id));
          }
        });
      });
    };

    const interval = setInterval(checkDeadlines, 60000); // Check every minute
    checkDeadlines(); // Initial check

    return () => clearInterval(interval);
  }, [processes, notifiedEvents]);

  const requestNotificationPermission = () => {
    if ("Notification" in window) {
      Notification.requestPermission().then(permission => {
        if (permission === "granted") {
          toast.success("Notificaciones del navegador activadas");
        }
      });
    }
  };

  const handleExtracted = (data: ExtractedSchedule) => {
    const events: SercopEvent[] = data.events.map((e, i) => ({
      id: crypto.randomUUID(),
      title: e.title,
      date: e.date.replace(" ", "T"), // Ensure ISO-ish format
      description: e.description
    }));
    setExtractedEvents(events);
  };

  const handleSaveProcess = () => {
    if (!newProcess.code || !newProcess.entityName || extractedEvents.length === 0) {
      toast.error("Por favor completa todos los campos y extrae el cronograma");
      return;
    }

    const process: SercopProcess = {
      id: crypto.randomUUID(),
      ...newProcess,
      schedule: extractedEvents,
      createdAt: new Date().toISOString(),
    };

    setProcesses([process, ...processes]);
    setIsAdding(false);
    setNewProcess({ code: "", providerName: "", entityName: "" });
    setExtractedEvents([]);
    toast.success("Proceso guardado correctamente");
  };

  const handleUpdateProcess = () => {
    if (!processToEdit) return;
    if (!processToEdit.code || !processToEdit.entityName) {
      toast.error("Por favor completa los campos obligatorios");
      return;
    }

    setProcesses(processes.map(p => p.id === processToEdit.id ? processToEdit : p));
    setProcessToEdit(null);
    toast.success("Proceso actualizado correctamente");
  };

  const filteredProcesses = processes.filter(p => 
    p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.providerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const upcomingEvents = processes
    .flatMap(p => p.schedule.map(e => ({ ...e, processCode: p.code })))
    .filter(e => !isPast(parseISO(e.date)))
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());

  return (
    <div className="min-h-screen bg-background font-sans text-foreground flex flex-col md:flex-row">
      <Toaster position="top-center" />
      
      {/* Sidebar / Navigation */}
      <aside className="w-full md:w-80 bg-card border-b md:border-b-0 md:border-r border-border p-8 flex flex-col gap-8 shrink-0">
        <div className="brand mb-4">
          <h1 className="font-serif italic text-2xl gold-text tracking-wider">LICITADOR PRO</h1>
        </div>

        <div className="hidden md:flex flex-col gap-6">
          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-[2px] gold-dim-text font-bold">Navegación</p>
            <nav className="flex flex-col gap-2">
              <Button variant="ghost" className="justify-start gap-3 gold-text hover:bg-secondary">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
              <Button variant="ghost" className="justify-start gap-3 text-muted-foreground hover:bg-secondary">
                <CalendarIcon className="w-4 h-4" />
                Calendario
              </Button>
              <Button variant="ghost" className="justify-start gap-3 text-muted-foreground hover:bg-secondary">
                <Bell className="w-4 h-4" />
                Notificaciones
              </Button>
            </nav>
          </div>

          <div className="mt-auto pt-8 border-t border-border space-y-4">
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3 text-muted-foreground hover:bg-secondary"
              onClick={requestNotificationPermission}
            >
              <Bell className="w-4 h-4" />
              Activar Alertas
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:bg-secondary">
              <Settings className="w-4 h-4" />
              Configuración
            </Button>
          </div>
        </div>

        <div className="md:hidden flex justify-around items-center">
          <Button variant="ghost" size="icon"><LayoutDashboard className="w-6 h-6" /></Button>
          <Button variant="ghost" size="icon"><CalendarIcon className="w-6 h-6" /></Button>
          <Button variant="ghost" size="icon"><Bell className="w-6 h-6" /></Button>
          <Button variant="ghost" size="icon"><Settings className="w-6 h-6" /></Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-12 max-w-6xl mx-auto w-full">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-12 border-b border-border pb-8">
          <div>
            <Badge variant="secondary" className="mb-4 gold-text border-border bg-secondary/50 px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
              Portal SERCOP Ecuador
            </Badge>
            <h2 className="text-4xl font-serif font-medium tracking-tight mb-2">Mis Procesos</h2>
            <p className="text-muted-foreground text-sm italic">Gestión inteligente de licitaciones y cronogramas</p>
          </div>
          
          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger
              render={
                <Button className="bg-primary text-primary-foreground hover:opacity-90 px-8 py-6 rounded-none font-bold uppercase tracking-widest text-xs">
                  <Plus className="w-4 h-4 mr-2" />
                  Nuevo Proceso
                </Button>
              }
            />
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto bg-card border-border rounded-none">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl gold-text">Agregar Nuevo Proceso</DialogTitle>
                <DialogDescription className="text-muted-foreground italic">
                  Ingresa los datos del proceso y sube una imagen del cronograma para extraer las fechas.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="code" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Código del Proceso</Label>
                    <Input 
                      id="code" 
                      placeholder="Ej: LICO-ENTIDAD-001" 
                      value={newProcess.code}
                      onChange={e => setNewProcess({...newProcess, code: e.target.value})}
                      className="bg-background border-border rounded-none focus:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="provider" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Nombre del Proveedor</Label>
                    <Input 
                      id="provider" 
                      placeholder="Tu Empresa S.A." 
                      value={newProcess.providerName}
                      onChange={e => setNewProcess({...newProcess, providerName: e.target.value})}
                      className="bg-background border-border rounded-none focus:ring-primary"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="entity" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Entidad Contratante</Label>
                  <Input 
                    id="entity" 
                    placeholder="Ministerio de..." 
                    value={newProcess.entityName}
                    onChange={e => setNewProcess({...newProcess, entityName: e.target.value})}
                    className="bg-background border-border rounded-none focus:ring-primary"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Cronograma (Imagen)</Label>
                  <ScheduleExtractor onExtracted={handleExtracted} />
                </div>

                {extractedEvents.length > 0 && (
                  <div className="space-y-2">
                    <Label>Fechas Detectadas ({extractedEvents.length})</Label>
                    <div className="border rounded-md p-2 space-y-1 max-h-40 overflow-y-auto bg-muted/30">
                      {extractedEvents.map((e, i) => (
                        <div key={i} className="text-xs flex justify-between py-1 border-b last:border-0">
                          <span className="font-medium truncate mr-2">{e.title}</span>
                          <span className="text-muted-foreground shrink-0">{format(parseISO(e.date), "dd/MM HH:mm")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button onClick={handleSaveProcess}>Guardar Proceso</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </header>

        <Tabs defaultValue="all" className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between gap-6 items-center">
            <TabsList className="grid w-full md:w-[400px] grid-cols-3 bg-card border border-border p-1 rounded-none">
              <TabsTrigger value="all" className="rounded-none data-[state=active]:bg-secondary data-[state=active]:gold-text">Todos</TabsTrigger>
              <TabsTrigger value="active" className="rounded-none data-[state=active]:bg-secondary data-[state=active]:gold-text">Activos</TabsTrigger>
              <TabsTrigger value="upcoming" className="rounded-none data-[state=active]:bg-secondary data-[state=active]:gold-text">Próximos</TabsTrigger>
            </TabsList>
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 gold-dim-text" />
              <Input 
                placeholder="Buscar por código, entidad o proveedor..." 
                className="pl-10 bg-card border-border rounded-none focus:ring-primary"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <TabsContent value="all" className="space-y-6">
            <div className="data-grid">
              <AnimatePresence mode="popLayout">
                {filteredProcesses.map((process) => (
                  <motion.div
                    key={process.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    layout
                  >
                    <ProcessCard process={process} onEdit={setProcessToEdit} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {filteredProcesses.length === 0 && (
                <div className="col-span-full py-20 text-center border-2 border-dashed rounded-xl">
                  <p className="text-muted-foreground">No se encontraron procesos.</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="upcoming">
            <Card>
              <CardHeader>
                <CardTitle>Próximos Hitos</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-4">
                    {upcomingEvents.map((event, i) => (
                      <div key={i} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors border">
                        <div className="bg-primary/10 p-2 rounded-md text-primary shrink-0">
                          <CalendarIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                            <h4 className="font-semibold truncate">{event.title}</h4>
                            <Badge variant="outline" className="font-mono text-[10px]">{event.processCode}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(parseISO(event.date), "PPPP p", { locale: es })}
                          </p>
                        </div>
                      </div>
                    ))}
                    {upcomingEvents.length === 0 && (
                      <p className="text-center py-10 text-muted-foreground">No hay eventos próximos.</p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={!!processToEdit} onOpenChange={(open) => !open && setProcessToEdit(null)}>
          <DialogContent className="sm:max-w-[500px] bg-card border-border rounded-none">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl gold-text">Editar Proceso</DialogTitle>
              <DialogDescription className="text-muted-foreground italic">
                Corrige cualquier error de tipeado en los datos del proceso.
              </DialogDescription>
            </DialogHeader>
            {processToEdit && (
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-code" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Código del Proceso</Label>
                    <Input 
                      id="edit-code" 
                      value={processToEdit.code}
                      onChange={e => setProcessToEdit({...processToEdit, code: e.target.value})}
                      className="bg-background border-border rounded-none focus:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-provider" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Nombre del Proveedor</Label>
                    <Input 
                      id="edit-provider" 
                      value={processToEdit.providerName}
                      onChange={e => setProcessToEdit({...processToEdit, providerName: e.target.value})}
                      className="bg-background border-border rounded-none focus:ring-primary"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-entity" className="text-[10px] uppercase tracking-widest gold-dim-text font-bold">Entidad Contratante</Label>
                  <Input 
                    id="edit-entity" 
                    value={processToEdit.entityName}
                    onChange={e => setProcessToEdit({...processToEdit, entityName: e.target.value})}
                    className="bg-background border-border rounded-none focus:ring-primary"
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setProcessToEdit(null)}>Cancelar</Button>
              <Button onClick={handleUpdateProcess}>Actualizar Datos</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
