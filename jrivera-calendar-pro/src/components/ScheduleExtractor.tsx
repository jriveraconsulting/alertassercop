/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Upload, FileText, Loader2, Camera } from "lucide-react";
import { extractScheduleFromImage } from "../services/geminiService";
import { ExtractedSchedule } from "../types";
import { toast } from "sonner";

interface Props {
  onExtracted: (schedule: ExtractedSchedule) => void;
}

export function ScheduleExtractor({ onExtracted }: Props) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      setPreview(reader.result as string);
      setLoading(true);
      try {
        const result = await extractScheduleFromImage(base64, file.type);
        onExtracted(result);
        toast.success("Cronograma extraído con éxito");
      } catch (error) {
        toast.error("Error al procesar la imagen");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Card className="border-dashed border-border border-2 bg-primary/5 rounded-none">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center justify-center space-y-4">
          {preview ? (
            <div className="relative w-full aspect-video rounded-none overflow-hidden border border-border">
              <img src={preview} alt="Preview" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              {loading && (
                <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 gold-text animate-spin" />
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Upload className="w-12 h-12 mb-4 gold-dim-text opacity-50" />
              <p className="text-xs uppercase tracking-widest gold-dim-text font-bold">Click para subir o arrastrar</p>
              <p className="text-[10px] text-muted-foreground mt-1 italic">PNG, JPG o PDF</p>
            </div>
          )}
          
          <div className="flex gap-2 w-full">
            <Button variant="outline" className="flex-1 relative rounded-none border-border gold-dim-text hover:gold-text hover:bg-secondary" disabled={loading}>
              <Camera className="w-4 h-4 mr-2" />
              Tomar Foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleImageUpload}
              />
            </Button>
            <Button variant="outline" className="flex-1 relative rounded-none border-border gold-dim-text hover:gold-text hover:bg-secondary" disabled={loading}>
              <FileText className="w-4 h-4 mr-2" />
              Subir Imagen
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleImageUpload}
              />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
