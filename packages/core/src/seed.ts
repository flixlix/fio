import {
  SCHEMA_VERSION,
  type Module,
  type Point,
  type PointKind,
  type Site,
} from "./schema"

const floors = [
  {
    id: "floor_basement",
    name: "Basement",
    rooms: [
      ["room_utility", "Utility room"],
      ["room_laundry", "Laundry"],
      ["room_workshop", "Workshop"],
    ],
  },
  {
    id: "floor_ground",
    name: "Ground floor",
    rooms: [
      ["room_hall", "Hall"],
      ["room_kitchen", "Kitchen"],
      ["room_living", "Living room"],
      ["room_dining", "Dining room"],
      ["room_wc", "Guest WC"],
      ["room_terrace", "Terrace"],
    ],
  },
  {
    id: "floor_first",
    name: "First floor",
    rooms: [
      ["room_landing", "Landing"],
      ["room_bedroom", "Bedroom"],
      ["room_kids", "Kids' room"],
      ["room_bath", "Bathroom"],
      ["room_office", "Office"],
    ],
  },
] as const

type RoomKey =
  | "utility"
  | "laundry"
  | "workshop"
  | "hall"
  | "kitchen"
  | "living"
  | "dining"
  | "wc"
  | "terrace"
  | "landing"
  | "bedroom"
  | "kids"
  | "bath"
  | "office"

type SeedPoint = [RoomKey, string, PointKind]

let pointSeq = 0
const pts = (list: SeedPoint[]): Point[] =>
  list.map(([room, name, kind]) => ({
    id: `pt_seed${String(++pointSeq).padStart(3, "0")}`,
    roomId: `room_${room}`,
    name,
    kind,
  }))

const mod = (
  code: string,
  row: number,
  type: Module["type"],
  rating: string,
  label: string,
  rcd: string | null,
  points: SeedPoint[] = [],
  units = type === "rcd" ? 2 : type === "main" ? 3 : 1
): Module => ({
  id: `mod_${code.toLowerCase()}`,
  code,
  type,
  rating,
  label,
  row,
  units,
  rcdId: rcd ? `mod_${rcd.toLowerCase()}` : null,
  points: pts(points),
})

export function createSeedSite(): Site {
  pointSeq = 0
  const modules: Module[] = [
    mod("Q1", 1, "main", "63 A", "Main switch", null),
    mod("SPD", 1, "other", "Type 2", "Surge protection", null, [], 1),
    mod("FI1", 1, "rcd", "40 A 30 mA", "RCD ground floor", null),
    mod("F1", 1, "breaker", "B16", "Kitchen sockets", "FI1", [
      ["kitchen", "Counter sockets left", "socket"],
      ["kitchen", "Counter sockets right", "socket"],
      ["kitchen", "Coffee machine", "appliance"],
    ]),
    mod("F2", 1, "breaker", "B16", "Dishwasher", "FI1", [
      ["kitchen", "Dishwasher", "appliance"],
    ]),
    mod(
      "F3",
      1,
      "breaker",
      "3×B16",
      "Cooktop",
      "FI1",
      [["kitchen", "Induction cooktop", "appliance"]],
      3
    ),
    mod("F4", 1, "breaker", "B16", "Oven", "FI1", [
      ["kitchen", "Oven", "appliance"],
    ]),
    mod("FI2", 2, "rcd", "40 A 30 mA", "RCD first floor & basement", null),
    mod("F5", 2, "breaker", "B10", "Ground floor lights", "FI1", [
      ["hall", "Ceiling light", "light"],
      ["kitchen", "Ceiling spots", "light"],
      ["living", "Ceiling light", "light"],
      ["dining", "Pendant over table", "light"],
      ["wc", "Mirror light", "light"],
    ]),
    mod("F6", 2, "breaker", "B16", "Living & dining sockets", "FI1", [
      ["living", "TV wall sockets", "socket"],
      ["living", "Sofa sockets", "socket"],
      ["dining", "Sockets", "socket"],
      ["hall", "Sockets", "socket"],
    ]),
    mod("F7", 2, "breaker", "B16", "Terrace", "FI1", [
      ["terrace", "Outdoor socket", "socket"],
      ["terrace", "Wall lights", "light"],
    ]),
    mod("F8", 2, "breaker", "B10", "First floor lights", "FI2", [
      ["landing", "Ceiling light", "light"],
      ["bedroom", "Ceiling light", "light"],
      ["kids", "Ceiling light", "light"],
      ["office", "Ceiling light", "light"],
    ]),
    mod("F9", 2, "breaker", "B16", "Bedroom & kids' sockets", "FI2", [
      ["bedroom", "Bedside sockets", "socket"],
      ["kids", "Sockets", "socket"],
    ]),
    mod("F10", 2, "breaker", "B16", "Bathroom", "FI2", [
      ["bath", "Mirror light", "light"],
      ["bath", "Ceiling spots", "light"],
      ["bath", "Sockets by the sink", "socket"],
      ["bath", "Towel heater", "appliance"],
    ]),
    mod("F11", 2, "breaker", "B16", "Office", "FI2", [
      ["office", "Desk sockets", "socket"],
      ["office", "Printer", "appliance"],
    ]),
    mod("F12", 3, "breaker", "B16", "Washing machine", "FI2", [
      ["laundry", "Washing machine", "appliance"],
    ]),
    mod("F13", 3, "breaker", "B16", "Dryer", "FI2", [
      ["laundry", "Dryer", "appliance"],
    ]),
    mod("F14", 3, "breaker", "B10", "Basement lights", "FI2", [
      ["utility", "Ceiling light", "light"],
      ["laundry", "Ceiling light", "light"],
      ["workshop", "Strip lights", "light"],
    ]),
    mod("F15", 3, "breaker", "B16", "Workshop sockets", "FI2", [
      ["workshop", "Workbench sockets", "socket"],
      ["workshop", "Freezer", "appliance"],
    ]),
    mod("F16", 3, "breaker", "B16", "Heating", null, [
      ["utility", "Heat pump controller", "appliance"],
      ["utility", "Circulation pump", "appliance"],
    ]),
    mod("F17", 3, "breaker", "B16", "Network cabinet", null, [
      ["utility", "Network cabinet sockets", "socket"],
    ]),
    mod("F18", 3, "breaker", "B6", "Doorbell & smoke detectors", null, [
      ["hall", "Doorbell transformer", "appliance"],
      ["landing", "Smoke detector base", "appliance"],
    ]),
    mod("F19", 3, "breaker", "B16", "Spare", "FI2"),
  ]
  const port = (
    n: number,
    room: RoomKey | null,
    jack: string,
    device: string,
    poe = false
  ) => ({
    n,
    roomId: room ? `room_${room}` : null,
    jack,
    device,
    poe,
  })
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "site_seed",
    name: "Lindenweg 12",
    version: 0,
    updatedAt: "2026-12-01T09:00:00.000Z",
    floors: floors.map((f) => ({
      id: f.id,
      name: f.name,
      rooms: f.rooms.map(([id, name]) => ({ id, name })),
    })),
    panels: [
      {
        id: "panel_main",
        name: "Main panel",
        roomId: "room_utility",
        rowCount: 3,
        unitsPerRow: 12,
        modules,
      },
    ],
    cabinets: [
      {
        id: "cab_main",
        name: "Network cabinet",
        roomId: "room_utility",
        portCount: 24,
        ports: [
          port(1, "living", "TV wall left", "TV"),
          port(2, "living", "TV wall right", "Game console"),
          port(3, "living", "Ceiling", "Wi-Fi access point", true),
          port(4, "office", "Desk left", "Desktop PC"),
          port(5, "office", "Desk right", "Docking station"),
          port(6, "office", "Window", "Printer"),
          port(7, "bedroom", "Bedside", ""),
          port(8, "kids", "Desk", "Laptop dock"),
          port(9, "landing", "Ceiling", "Wi-Fi access point", true),
          port(10, "kitchen", "Counter", "Smart speaker"),
          port(11, "terrace", "Eaves", "Camera garden", true),
          port(12, "hall", "Front door", "Video doorbell", true),
          port(13, "workshop", "Workbench", ""),
          port(14, "utility", "Heat pump", "Heat pump gateway"),
        ],
      },
    ],
  }
}
