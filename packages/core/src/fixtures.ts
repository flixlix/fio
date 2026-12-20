import type { Op } from "./ops"
import { SCHEMA_VERSION, type Site } from "./schema"

export interface ApplyOpsCase {
  name: string
  ops: Op[]
}

export function fixtureSite(): Site {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "site_fx",
    name: "Fixture home",
    version: 3,
    updatedAt: "2026-12-01T09:00:00.000Z",
    floors: [
      {
        id: "floor_g",
        name: "Ground floor",
        rooms: [
          { id: "room_kitchen", name: "Kitchen" },
          { id: "room_hall", name: "Hall" },
        ],
      },
      {
        id: "floor_1",
        name: "First floor",
        rooms: [{ id: "room_bath", name: "Bathroom" }],
      },
    ],
    panels: [
      {
        id: "panel_a",
        name: "Main panel",
        roomId: "room_hall",
        rowCount: 2,
        unitsPerRow: 12,
        modules: [
          {
            id: "mod_q1",
            code: "Q1",
            type: "main",
            rating: "63 A",
            label: "Main switch",
            row: 1,
            units: 3,
            rcdId: null,
            points: [],
          },
          {
            id: "mod_fi1",
            code: "FI1",
            type: "rcd",
            rating: "40 A 30 mA",
            label: "",
            row: 1,
            units: 2,
            rcdId: null,
            points: [],
          },
          {
            id: "mod_f1",
            code: "F1",
            type: "breaker",
            rating: "B16",
            label: "Kitchen sockets",
            row: 1,
            units: 1,
            rcdId: "mod_fi1",
            points: [
              {
                id: "pt_1",
                roomId: "room_kitchen",
                name: "Counter sockets",
                kind: "socket",
              },
              {
                id: "pt_2",
                roomId: "room_kitchen",
                name: "Dishwasher",
                kind: "appliance",
              },
            ],
          },
          {
            id: "mod_f2",
            code: "F2",
            type: "breaker",
            rating: "B10",
            label: "Lights",
            row: 1,
            units: 1,
            rcdId: "mod_fi1",
            points: [
              {
                id: "pt_3",
                roomId: "room_hall",
                name: "Ceiling light",
                kind: "light",
              },
            ],
          },
          {
            id: "mod_fi2",
            code: "FI2",
            type: "rcd",
            rating: "40 A 30 mA",
            label: "",
            row: 2,
            units: 2,
            rcdId: null,
            points: [],
          },
          {
            id: "mod_f3",
            code: "F3",
            type: "breaker",
            rating: "B16",
            label: "Bathroom",
            row: 2,
            units: 1,
            rcdId: "mod_fi2",
            points: [
              {
                id: "pt_4",
                roomId: "room_bath",
                name: "Mirror light",
                kind: "light",
              },
            ],
          },
        ],
      },
    ],
    cabinets: [
      {
        id: "cab_a",
        name: "Network cabinet",
        roomId: "room_hall",
        portCount: 8,
        ports: [
          {
            n: 1,
            roomId: "room_kitchen",
            jack: "Counter",
            device: "Speaker",
            poe: false,
          },
          { n: 2, roomId: "room_bath", jack: "", device: "", poe: false },
        ],
      },
    ],
  }
}

const newModule = (id: string, code: string, row: number) => ({
  id,
  code,
  type: "breaker" as const,
  rating: "B16",
  label: "",
  row,
  units: 1,
  rcdId: null,
  points: [],
})

export const applyOpsCases: ApplyOpsCase[] = [
  { name: "rename site", ops: [{ type: "site.rename", name: "New name" }] },
  {
    name: "add floor at index",
    ops: [
      {
        type: "floor.add",
        floor: { id: "floor_b", name: "Basement", rooms: [] },
        index: 0,
      },
    ],
  },
  {
    name: "rename floor",
    ops: [{ type: "floor.rename", floorId: "floor_1", name: "Upstairs" }],
  },
  {
    name: "move floor",
    ops: [{ type: "floor.move", floorId: "floor_1", index: 0 }],
  },
  {
    name: "remove floor unlinks its rooms",
    ops: [{ type: "floor.remove", floorId: "floor_1" }],
  },
  {
    name: "add room",
    ops: [
      {
        type: "room.add",
        floorId: "floor_1",
        room: { id: "room_office", name: "Office" },
      },
    ],
  },
  {
    name: "rename room",
    ops: [{ type: "room.rename", roomId: "room_hall", name: "Entrance" }],
  },
  {
    name: "move room to another floor",
    ops: [
      { type: "room.move", roomId: "room_hall", floorId: "floor_1", index: 0 },
    ],
  },
  {
    name: "remove room unlinks points, ports and panel",
    ops: [{ type: "room.remove", roomId: "room_hall" }],
  },
  {
    name: "add panel",
    ops: [
      {
        type: "panel.add",
        panel: {
          id: "panel_b",
          name: "Garage",
          roomId: null,
          rowCount: 1,
          unitsPerRow: 12,
          modules: [],
        },
      },
    ],
  },
  {
    name: "shrink panel rows clamps modules",
    ops: [{ type: "panel.update", panelId: "panel_a", patch: { rowCount: 1 } }],
  },
  { name: "remove panel", ops: [{ type: "panel.remove", panelId: "panel_a" }] },
  {
    name: "add modules at end of row 2",
    ops: [
      {
        type: "module.add",
        panelId: "panel_a",
        modules: [newModule("mod_f4", "F4", 2), newModule("mod_f5", "F5", 2)],
      },
    ],
  },
  {
    name: "add module after another",
    ops: [
      {
        type: "module.add",
        panelId: "panel_a",
        modules: [newModule("mod_f1b", "F1a", 1)],
        afterId: "mod_f1",
      },
    ],
  },
  {
    name: "add module grows rows",
    ops: [
      {
        type: "module.add",
        panelId: "panel_a",
        modules: [newModule("mod_f9", "F9", 4)],
      },
    ],
  },
  {
    name: "update module",
    ops: [
      {
        type: "module.update",
        panelId: "panel_a",
        moduleId: "mod_f2",
        patch: { label: "Hall lights", rating: "B6" },
      },
    ],
  },
  {
    name: "changing an RCD's type releases its breakers",
    ops: [
      {
        type: "module.update",
        panelId: "panel_a",
        moduleId: "mod_fi1",
        patch: { type: "other" },
      },
    ],
  },
  {
    name: "remove RCD clears references",
    ops: [
      { type: "module.remove", panelId: "panel_a", moduleIds: ["mod_fi2"] },
    ],
  },
  {
    name: "move module within row",
    ops: [
      {
        type: "module.move",
        panelId: "panel_a",
        moduleId: "mod_f2",
        row: 1,
        index: 0,
      },
    ],
  },
  {
    name: "move module to other row",
    ops: [
      {
        type: "module.move",
        panelId: "panel_a",
        moduleId: "mod_f1",
        row: 2,
        index: 1,
      },
    ],
  },
  {
    name: "move module to new row",
    ops: [
      {
        type: "module.move",
        panelId: "panel_a",
        moduleId: "mod_f3",
        row: 3,
        index: 0,
      },
    ],
  },
  {
    name: "assign RCD",
    ops: [
      {
        type: "rcd.assign",
        panelId: "panel_a",
        rcdId: "mod_fi2",
        moduleIds: ["mod_f1", "mod_f2"],
      },
    ],
  },
  {
    name: "unassign RCD ignores main switch",
    ops: [
      {
        type: "rcd.assign",
        panelId: "panel_a",
        rcdId: null,
        moduleIds: ["mod_f3", "mod_q1"],
      },
    ],
  },
  {
    name: "add points",
    ops: [
      {
        type: "point.add",
        panelId: "panel_a",
        moduleId: "mod_f3",
        points: [
          {
            id: "pt_5",
            roomId: "room_bath",
            name: "Towel heater",
            kind: "appliance",
          },
        ],
      },
    ],
  },
  {
    name: "update point",
    ops: [
      {
        type: "point.update",
        panelId: "panel_a",
        moduleId: "mod_f1",
        pointId: "pt_2",
        patch: { roomId: "room_hall", name: "Dryer" },
      },
    ],
  },
  {
    name: "remove point",
    ops: [
      {
        type: "point.remove",
        panelId: "panel_a",
        moduleId: "mod_f1",
        pointId: "pt_1",
      },
    ],
  },
  {
    name: "move point to another module",
    ops: [
      {
        type: "point.move",
        panelId: "panel_a",
        pointId: "pt_2",
        toModuleId: "mod_f3",
        index: 0,
      },
    ],
  },
  {
    name: "reorder point",
    ops: [
      {
        type: "point.move",
        panelId: "panel_a",
        pointId: "pt_2",
        toModuleId: "mod_f1",
        index: 0,
      },
    ],
  },
  {
    name: "add cabinet",
    ops: [
      {
        type: "cabinet.add",
        cabinet: {
          id: "cab_b",
          name: "Attic switch",
          roomId: null,
          portCount: 8,
          ports: [],
        },
      },
    ],
  },
  {
    name: "update cabinet",
    ops: [
      {
        type: "cabinet.update",
        cabinetId: "cab_a",
        patch: { portCount: 12, name: "Rack" },
      },
    ],
  },
  {
    name: "remove cabinet",
    ops: [{ type: "cabinet.remove", cabinetId: "cab_a" }],
  },
  {
    name: "set existing port",
    ops: [
      {
        type: "port.set",
        cabinetId: "cab_a",
        n: 2,
        patch: { device: "Mirror TV", poe: true },
      },
    ],
  },
  {
    name: "set new port keeps order",
    ops: [
      {
        type: "port.set",
        cabinetId: "cab_a",
        n: 5,
        patch: { roomId: "room_hall", jack: "Door" },
      },
    ],
  },
  {
    name: "set port beyond count grows cabinet",
    ops: [
      {
        type: "port.set",
        cabinetId: "cab_a",
        n: 24,
        patch: { device: "Camera", poe: true },
      },
    ],
  },
  {
    name: "clear ports",
    ops: [{ type: "port.clear", cabinetId: "cab_a", ns: [1, 2] }],
  },
  {
    name: "several ops apply in order",
    ops: [
      {
        type: "room.add",
        floorId: "floor_g",
        room: { id: "room_garage", name: "Garage" },
      },
      {
        type: "module.add",
        panelId: "panel_a",
        modules: [newModule("mod_f4", "F4", 2)],
      },
      {
        type: "point.add",
        panelId: "panel_a",
        moduleId: "mod_f4",
        points: [
          {
            id: "pt_6",
            roomId: "room_garage",
            name: "Garage door",
            kind: "appliance",
          },
        ],
      },
      {
        type: "rcd.assign",
        panelId: "panel_a",
        rcdId: "mod_fi2",
        moduleIds: ["mod_f4"],
      },
    ],
  },
  {
    name: "error: unknown panel",
    ops: [{ type: "module.remove", panelId: "panel_x", moduleIds: [] }],
  },
  {
    name: "error: unknown room on point",
    ops: [
      {
        type: "point.update",
        panelId: "panel_a",
        moduleId: "mod_f1",
        pointId: "pt_1",
        patch: { roomId: "room_x" },
      },
    ],
  },
  {
    name: "error: assigning a breaker as RCD",
    ops: [
      {
        type: "rcd.assign",
        panelId: "panel_a",
        rcdId: "mod_f1",
        moduleIds: ["mod_f2"],
      },
    ],
  },
  {
    name: "error: duplicate module id",
    ops: [
      {
        type: "module.add",
        panelId: "panel_a",
        modules: [newModule("mod_f1", "F7", 1)],
      },
    ],
  },
  {
    name: "error: port zero",
    ops: [{ type: "port.set", cabinetId: "cab_a", n: 0, patch: {} }],
  },
  {
    name: "error: later op fails, nothing applies",
    ops: [
      { type: "site.rename", name: "Should not stick" },
      {
        type: "point.remove",
        panelId: "panel_a",
        moduleId: "mod_missing",
        pointId: "pt_1",
      },
    ],
  },
]
