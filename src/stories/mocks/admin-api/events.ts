import type { AdminEventsAPI } from "@/services/admin/api/events";
import { eventRow, drop, put } from "../content";
import { findItem, list, mockApi } from "../runtime";
export const adminEvents = {
  findAll: mockApi<AdminEventsAPI["findAll"]>((db, filter, page) =>
    list(db.content.events.map(eventRow), filter, page),
  ),
  find: mockApi<AdminEventsAPI["find"]>((db, id) =>
    findItem(db.content.events, id),
  ),
  save: mockApi<AdminEventsAPI["save"]>((db, input) =>
    put(db.content.events, input),
  ),
  remove: mockApi<AdminEventsAPI["remove"]>((db, id) =>
    drop(db.content.events, id),
  ),
} satisfies AdminEventsAPI;
