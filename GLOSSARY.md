# fio

fio maps a home's electrical panel and network cabinet, so anyone can find which switch feeds a light, socket or appliance, and where each network port leads.

## Places

**Site**:
One place someone maps, with its own floors, panels and cabinets, such as a flat or a holiday house. In the apps and in emails people read "home"; code, links and the API say site.
_Avoid_: House, map, project

**Floor**:
A level of a **Site**. A **Site** has one until a second is added.
_Avoid_: Level, storey

**Room**:
A named area on a **Floor**. Optional wherever it appears.
_Avoid_: Area, space, zone

## Electrical panel

**Panel**:
A box of **Switches** in **Rows**, named by the person, such as "Main panel" or "Garage".
_Avoid_: Board, fuse box, distribution board, consumer unit, sub-panel

**Row**:
One horizontal line of **Switches** in a **Panel**, counted from the top.
_Avoid_: Rail, DIN rail, line

**Slot**:
The width of the narrowest **Switch**. A **Row** holds a fixed number of **Slots**, and a wide **Switch** takes several.
_Avoid_: Unit, module width, TE, space

**Switch**:
Anything that sits in a **Row** and can be switched off. The person can label it an **RCD**, a **Main switch** or other.
_Avoid_: Module, device, fuse

**Breaker**:
The everyday word for a **Switch** that turns off **Things**.
_Avoid_: Circuit, circuit breaker, MCB, fuse

**Feeds**:
What goes off with a **Switch**: its **Things** and any other **Switches**. Seen from the other side, a **Switch** is "fed by" one other **Switch**, in any **Panel**.
_Avoid_: Protects, behind, upstream, downstream

**RCD**:
A **Switch** with a test button.
_Avoid_: GFCI, FI, residual current device, RCBO

**Main switch**:
The **Switch** that cuts power to the whole **Panel**.
_Avoid_: Isolator, master switch

**Code**:
The short name printed on a **Switch**, one letter per **Panel** and a number that counts up, such as A1, A2, then B1 on the second **Panel**. fio assigns it.
_Avoid_: Number, ID, designation

**Label**:
The words next to a **Switch** that say what it feeds, such as "Kitchen sockets".
_Avoid_: Description, name, note

**Thing**:
A light, socket or appliance that a **Breaker** feeds, named by the person.
_Avoid_: Point, circuit, outlet, load, consumer, device

**Kind**:
What a **Thing** is: Light, Socket or Appliance. The person picks it.
_Avoid_: Type, category

## Network cabinet

**Cabinet**:
The box where network cables meet, with numbered **Ports**.
_Avoid_: Rack, network panel, patch panel

**Port**:
One numbered socket in a **Cabinet**, leading to a **Jack** and on to a **Device**.
_Avoid_: Patch port, socket, outlet

**Jack**:
The network socket in the wall at the far end of a **Port**, such as "Office, left".
_Avoid_: Wall port, outlet, RJ45

**Device**:
What is plugged into a **Jack**, such as a Wi-Fi access point or a camera. Some draw power over the cable (PoE).
_Avoid_: Client, endpoint, thing

**Spare**:
A **Port** with nothing recorded behind it.
_Avoid_: Free, unused, empty

## Mapping and finding

**Mapping**:
Finding out which **Breaker** feeds each **Thing**, by switching **Breakers** off and seeing what goes dead.
_Avoid_: Tracing, labelling, setup

**Panel first**:
A way of **Mapping**: switch one **Breaker** off, then add every **Thing** that went dead.
_Avoid_: Walk, breaker-first

**Thing first**:
A way of **Mapping**: pick one **Thing**, then switch **Breakers** off until it goes dead.
_Avoid_: Search, hunt

**Unmapped**:
A **Breaker** with no **Things** yet, or a **Thing** whose **Breaker** hasn't been found.
_Avoid_: Unknown, missing, empty

**Lookup**:
Answering "which **Switch** do I switch off for this?" for a **Thing**, **Room** or **Port**.
_Avoid_: Search, query, ask

**Position**:
Where a **Switch** sits, said in words, such as "Top row, the 3rd from the left".
_Avoid_: Location, coordinates, slot

## Sharing

**Member**:
A person with an account who can open a **Site**, as its **Owner** or an **Editor**.
_Avoid_: User, collaborator

**Owner**:
A **Member** who can also delete the **Site**, send **Invites** and remove other **Members**. A **Site** can have several.
_Avoid_: Admin

**Editor**:
A **Member** who can change the **Site** and its **Share links**, but not delete it or manage **Members**.
_Avoid_: Collaborator, writer

**Invite**:
An offer, sent by email, to become a **Member** of a **Site**.
_Avoid_: Request

**Share link**:
A named, read-only link to a **Site** for people without an account, such as "Label on panel". It can be revoked or set to expire.
_Avoid_: Public link, viewer link, QR link

**Visibility**:
How much a **Share link** shows: Full, or Public, which hides **Device** names.
_Avoid_: Privacy, access level

**Label sheet**:
The printed A4 page with a **Strip** for each **Row** and a QR code that opens a **Share link**.
_Avoid_: Printout, PDF, labels

**Strip**:
The printed band of **Codes** and **Labels** that sticks under one **Row**.
_Avoid_: Label strip, legend
