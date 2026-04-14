/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SercopEvent {
  id: string;
  title: string;
  date: string; // ISO string
  description?: string;
}

export interface SercopProcess {
  id: string;
  code: string;
  providerName: string;
  entityName: string;
  schedule: SercopEvent[];
  createdAt: string;
}

export interface ExtractedSchedule {
  events: {
    title: string;
    date: string; // YYYY-MM-DD HH:mm
    description?: string;
  }[];
}
