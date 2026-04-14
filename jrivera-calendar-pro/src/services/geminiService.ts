/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedSchedule } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractScheduleFromImage(base64Image: string, mimeType: string): Promise<ExtractedSchedule> {
  const prompt = `
    Eres un experto en el portal de compras públicas de Ecuador (SERCOP). 
    Analiza la imagen adjunta que contiene el cronograma de un proceso de contratación.
    Extrae cada una de las etapas del cronograma, incluyendo el nombre de la etapa, la fecha y la hora.
    
    Importante:
    - Las fechas suelen estar en formato DD/MM/AAAA HH:mm.
    - Asegúrate de extraer el año correctamente.
    - Devuelve la información en un formato JSON estructurado.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          events: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Nombre de la etapa del cronograma" },
                date: { type: Type.STRING, description: "Fecha y hora en formato YYYY-MM-DD HH:mm" },
                description: { type: Type.STRING, description: "Descripción adicional si existe" }
              },
              required: ["title", "date"]
            }
          }
        },
        required: ["events"]
      }
    }
  });

  try {
    return JSON.parse(response.text) as ExtractedSchedule;
  } catch (error) {
    console.error("Error parsing Gemini response:", error);
    throw new Error("No se pudo procesar el cronograma de la imagen.");
  }
}

export async function extractScheduleFromText(text: string): Promise<ExtractedSchedule> {
  const prompt = `
    Analiza el siguiente texto que contiene información de un cronograma de compras públicas de Ecuador.
    Extrae las etapas, fechas y horas.
    
    Texto:
    ${text}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          events: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                date: { type: Type.STRING, description: "YYYY-MM-DD HH:mm" },
                description: { type: Type.STRING }
              },
              required: ["title", "date"]
            }
          }
        },
        required: ["events"]
      }
    }
  });

  return JSON.parse(response.text) as ExtractedSchedule;
}
