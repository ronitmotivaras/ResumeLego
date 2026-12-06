# ResumeLego Tasks

- [x] Improve "Your resume is empty" box in preview (softer/smaller icon + "Add a section from the left to start.")
- [x] Shared `<DateField />` (Month + Year dropdowns) in Experience, Projects ("Ongoing" -> "Present"), Education, Certifications, Achievements (single date + "Old date" for legacy text)
- [x] 7: Summary panel with Added and Library cards (one summary at a time, "Use instead", "Change"), "+ New summary for this resume", "Manage summaries" drawer, empty state, no dropdown or textarea
- [x] 6: Skills: drag the groups, drag the chips inside a group, hide a chip with x, "N hidden - Show", "Reset to Library order", Single list drag order (hiddenSkillIds, skillOrder, singleListOrder)
- [x] 3: inline "Add" form for empty Header fields (this resume only / also save to Library), "Only in this resume" badge, "Save to Library", edit pencil, "Reset to Library value"
- [x] Item 1 (Laptop-touchpad-friendly smooth zoom): input type detection (PINCH_SPEED=0.006, TOUCHPAD_SPEED=0.0015, WHEEL_SPEED=0.0004), sensitivity (Low/Med/High in localStorage), per-frame cap MAX_FRAME_STEP=0.02, low-pass inertia filter + 120ms idle reset + 300ms reverse drop, SMOOTH_MS=120 glide, zoom slider (25-300%), Ctrl+Shift+Z debug overlay
- [x] Item 2 (Toolbar & PreviewArea): `<PreviewArea>` flex-col `h-full overflow-hidden`, sticky/fixed `<Toolbar />` never scrolled/scaled, `<ScrollArea>` with wheel listener attached ONLY to it, `<SizedWrapper>` + `<A4Page />`
- [x] Step A: ONE shared, config-driven `<ItemForm />` + fields config + matching Zod schemas per section type on server
- [x] Item 5: "Edit for this resume" on every added card (`section.config.overrides[itemId]`, badge, "Reset to Library version", preview + PDF + draft)
- [x] Item 4: "+ New <item> for this resume" in EVERY section (`section.config.localItems`, "Only in this resume" badge, "Save to Library", edit, remove, duplicate, counts, preview + PDF + draft)
