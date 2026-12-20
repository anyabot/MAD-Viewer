import { it } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BUFF_CATEGORY, KIND_ICON, KIND_ORDER, OP_LABEL, SKILL_CATEGORY_LABEL, STAT_LABEL,
  INFUSION_PATHS, RAW_STAT_PCT, TYPE_FIELD, birthdayText, computeStats, datePlacesOf,
  detailSummary, infusionNodes, equipmentGrants, equipmentSlotsOf, filterRows, gateSummary,
  giftsOf, isPlayable, labelOf, opAmounts, rosterNote, roundStat, skillGrades, skillsAtGrade,
  skinIconNames, skinsByCharacter, statAmount, statGrades, typeLabel, typeOf, typeTint,
} from '../lib/characters.ts';
import { dropPlaceholderTiers } from '../lib/data.ts';

it('characters.json, icons.json and skin_list.json agree', () => {
  const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const charData = dropPlaceholderTiers(read('public/data/characters.json'));
  const { characters, types, items, places, equipment, skills } = charData;
  const icons = read('public/data/icons.json').groups;
  const skins = read('public/data/skin_list.json').skins;

  const has = (group, name) => !!name && icons[group].includes(name);
  const anyOf = (group, names) => names.some((n) => has(group, n));

  for (const [table, rows] of Object.entries(types)) {
    assert.ok(Object.keys(rows).length > 0, `${table} has rows`);
    for (const [value, row] of Object.entries(rows)) {
      assert.ok(row.name, `${table}[${value}] has a display name`);
      assert.ok(typeLabel(row), `${table}[${value}] (${row.name}) renders a label`);
    }
  }

  for (const [value, row] of Object.entries(types.attribute)) {
    assert.match(typeTint(row) ?? '', /^#[0-9A-F]{6}$/i, `attribute[${value}] colour`);
  }
  for (const table of ['role', 'position', 'division', 'faction']) {
    for (const row of Object.values(types[table])) assert.equal(typeTint(row), null);
  }
  assert.ok(!filterRows(types, 'attribute').some(([value]) => value === '0'));
  assert.equal(filterRows(types, 'attribute').length,
    Object.keys(types.attribute).length - 1);
  assert.equal(filterRows(types, 'faction').length, Object.keys(types.faction).length);
  assert.ok(!Object.values(characters).some((c) => c.attributeType === 0),
    'no character has attribute 0');
  assert.ok(has('ui', 'Slot_Icon_Star'));
  for (const kind of KIND_ORDER) assert.ok(has('ui', KIND_ICON[kind]), KIND_ICON[kind]);

  const playable = Object.values(characters).filter((c) => isPlayable(c) && !c.unreleased);
  assert.ok(playable.length > 0, 'playable characters are present');

  for (const entry of playable) {
    assert.ok(entry.name, `${entry.code} has a name`);
    assert.ok(anyOf('char', [entry.iconPath, `Icon_${entry.code}`]),
      `${entry.code} has a portrait`);
    assert.ok(anyOf('cutin', [`Cut_${entry.code}`, `CUT_${entry.code}`]),
      `${entry.code} has cut-in art`);
    assert.ok(entry.defaultStar >= 1 && entry.defaultStar <= charData.statCaps.star,
      `${entry.code} rarity ${entry.defaultStar}`);
    for (const table of Object.keys(TYPE_FIELD)) {
      assert.ok(typeOf(entry, types, table), `${entry.code} resolves ${table}`);
    }
    if (!entry.birthday) continue;
    assert.match(birthdayText(entry) ?? '', /^[A-Z][a-z]+ \d+$/, `${entry.code} birthday`);
    assert.match(birthdayText(entry, 'ko') ?? '', /^\d+월 \d+일$/, `${entry.code} birthday ko`);
  }

  const unreleased = Object.values(characters).filter((c) => c.unreleased);
  for (const entry of unreleased) {
    assert.equal(entry.defaultStar, undefined, `${entry.code} has no rarity`);
    assert.equal(entry.characterType, undefined, `${entry.code} has no base row`);
    assert.equal(entry.artist, null);
    for (const table of Object.keys(TYPE_FIELD)) {
      assert.equal(typeOf(entry, types, table), null, `${entry.code} has no ${table}`);
    }
  }
  const npcs = Object.values(characters).filter((c) => !isPlayable(c) && !c.unreleased);
  assert.ok(npcs.length > 0);
  for (const npc of npcs) {
    assert.equal(npc.defaultStar, undefined, `${npc.code} has no rarity`);
    assert.equal(npc.birthday, undefined, `${npc.code} has no birthday`);
    assert.equal(birthdayText(npc), null);
  }
  const byCharacter = skinsByCharacter(skins);
  assert.ok(byCharacter.size > 0, 'some characters have skins');

  const unresolved = [];
  for (const [code, list] of byCharacter) {
    const entry = characters[code] ?? null;
    const order = list.map((s) => KIND_ORDER.indexOf(s.kind));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), `${code} skins ordered`);
    for (const skin of list) {
      const names = skinIconNames(skin, entry);
      if (entry && isPlayable(entry) && !entry.unreleased && !anyOf('skin', names.skin) && !anyOf('char', names.char)) unresolved.push(skin.key);
    }
  }
  assert.deepEqual(unresolved, [], 'every skin of a released unit has a thumbnail or portrait');

  const storyOnly = Object.values(characters).filter((c) => c.storyOnly);
  for (const c of storyOnly) {
    assert.ok(c.name && c.actorId, `${c.code} has a script name and actor id`);
    assert.equal(c.characterType, undefined, `${c.code} has no master-data row`);
    assert.equal(rosterNote(c).label, 'STORY');
    assert.ok(byCharacter.has(c.code), `${c.code} is a rig in the skin list`);
  }
  for (const entry of Object.values(characters)) {
    for (const field of ['hobby', 'specialty', 'likes', 'comment', 'artist', 'cv']) {
      const value = entry[field];
      assert.ok(value == null || (!value.includes('준비중') && !value.startsWith('#####')),
        `${entry.code}.${field} is not a placeholder: ${value}`);
    }
  }

  const LATIN = /^[\x20-\x7E -ɏ‘’]+$/;
  for (const entry of playable) {
    assert.ok(entry.nameEn == null || LATIN.test(entry.nameEn),
      `${entry.code} English name is Latin: ${entry.nameEn}`);
  }
  for (const npc of npcs) {
    assert.ok(npc.nameEn == null || LATIN.test(npc.nameEn),
      `${npc.code} English name is Latin or absent: ${npc.nameEn}`);
  }
  for (const entry of playable) {
    const gifts = giftsOf(entry, items);
    assert.equal(gifts.length, (entry.giftItems ?? []).length, `${entry.code} resolves every liked gift`);
    for (const gift of gifts) {
      assert.ok(gift.name, `gift ${gift.id} has a name`);
      assert.ok(has('item', gift.icon), `gift ${gift.id} icon ${gift.icon}`);
    }
  }

  for (const entry of playable) {
    const regions = datePlacesOf(entry, places);
    assert.ok(regions.length > 0, `${entry.code} has a date region`);
    if (!entry.datePlaces) continue;
    for (const { division, places: venues } of regions) {
      assert.ok(types.division[String(division)], `division ${division} resolves`);
      assert.deepEqual(venues.map((v) => v.id), entry.datePlaces,
        `${entry.code} shows the venues its script visits, in script order`);
      for (const venue of venues) {
        assert.ok((places[String(division)] ?? []).includes(venue),
          `venue ${venue.id} is in division ${division}`);
        assert.ok(venue.name, `venue ${venue.id} has a name`);
        assert.ok(has('place', venue.thumbnail), `venue ${venue.id} art ${venue.thumbnail}`);
      }
    }
  }
  for (const entry of playable) {
    const grades = skillGrades(entry, charData);
    assert.deepEqual(grades, Array.from({ length: charData.statCaps.star }, (_, i) => i + 1).filter((g) => g >= entry.defaultStar),
      `${entry.code} (starts ${entry.defaultStar}★) skill grades`);
    for (const grade of grades) {
      const list = skillsAtGrade(entry, charData, grade);
      assert.ok(list.length > 0, `${entry.code} ${grade}★ has skills`);
      for (const skill of list) {
        assert.ok(skill.name, `${entry.code} skill ${skill.id} has a name`);
        assert.ok(SKILL_CATEGORY_LABEL[skill.categorize], `skill ${skill.id} category`);
        assert.ok(has('skill', skill.icon), `skill ${skill.id} icon ${skill.icon}`);
        assert.equal(skill.desc.length, skill.maxLevel,
          `skill ${skill.id} has one description per level`);
        for (const text of skill.desc) {
          assert.ok(text || skill.categorize === 5, `skill ${skill.id} description is not empty`);
          assert.ok(!/\[(effect|value_per|value|time|rate),?/.test(text),
            `skill ${skill.id} fully expanded: ${text}`);
        }
        assert.ok(skill.openStar <= grade, `skill ${skill.id} is open at ${grade}★`);
      }
    }
  }
  for (const entry of playable) {
    const patterns = entry.battlePatterns;
    assert.ok(patterns, `${entry.code} has a rotation`);
    const own = new Set(Object.values(
      charData.skillSets[String(entry.skillSetGroup)]).flat());
    for (const key of ['start', 'repeat']) {
      for (const rot of patterns[key] ?? []) {
        assert.ok(rot.steps.length, `${entry.code} ${key} rotation is not empty`);
        for (const id of rot.steps) {
          assert.ok(own.has(id), `${entry.code} ${key} step ${id} is one of its skills`);
        }
      }
    }
    assert.ok((patterns.repeat ?? []).length, `${entry.code} has a looping rotation`);
    for (const key of ['start', 'repeat']) {
      const order = (patterns[key] ?? []).map((r) => r.order);
      assert.deepEqual(order, [...order].sort((a, b) => a - b),
        `${entry.code} ${key} rotations are in evaluation order`);
    }
  }
  for (const [type, slot] of Object.entries(equipment)) {
    assert.ok(slot.name, `equipment ${type} has a name`);
    assert.ok(has('equip', slot.icon), `equipment ${type} icon ${slot.icon}`);
    for (const tier of slot.tiers ?? []) {
      assert.ok(has('equip', tier.icon),
        `equipment ${type} tier ${tier.tier} icon ${tier.icon}`);
    }
  }
  for (const entry of playable) {
    const slots = equipmentSlotsOf(entry, equipment);
    assert.equal(slots.length, (entry.equipmentSlots ?? []).length, `${entry.code} resolves every equipment slot`);
  }

  let buffed = 0;
  for (const skill of Object.values(skills)) {
    assert.equal(skill.buffs.length, skill.desc.length,
      'buff lists align with descriptions');
    for (const level of skill.buffs) {
      for (const buff of level) {
        buffed += 1;
        assert.ok(buff.name, 'buff has a name');
        assert.ok(!buff.icon || has('buff', buff.icon), `buff icon ${buff.icon}`);
        assert.ok(BUFF_CATEGORY[buff.categorize] || buff.categorize === 0,
          `buff category ${buff.categorize}`);
        for (const text of [buff.name, buff.desc]) {
          assert.ok(!/\[(effect|value_per|value|time|rate),?/.test(text ?? ''),
            `buff text fully expanded: ${text}`);
        }
      }
    }
  }
  assert.ok(buffed > 0, 'skills apply buffs');
  const scaling = Object.values(skills).find(
    (s) => s.levelable && s.buffs[0].length
      && JSON.stringify(s.buffs[0]) !== JSON.stringify(s.buffs[s.buffs.length - 1]));
  assert.ok(scaling, 'a buff scales with skill level');

  const levelled = Object.values(skills).filter((s) => s.levelable);
  assert.ok(levelled.length > 0);
  assert.ok(levelled.some((s) => s.desc[0] !== s.desc[s.desc.length - 1]),
    'skill descriptions change with level');

  let ops = 0;
  const ownSkills = new Set(playable.flatMap((e) => Object.values(charData.skillSets[String(e.skillSetGroup)]).flat().map(String)));
  for (const [id, skill] of Object.entries(skills)) {
    const b = skill.behaviour;
    if (!b && !ownSkills.has(id)) continue;
    assert.ok(b, `skill ${id} (${skill.name}) has a behaviour graph`);
    const passive = skill.categorize === 4 || skill.skillType === 13;
    assert.equal(!!(b.stats || b.triggers), passive,
      `skill ${id} routes through the ${passive ? 'passive' : 'active'} tables`);
    const opLists = [
      ...(b.hits ?? []).map((h) => h.ops),
      ...(b.triggers ?? []).map((t) => t.ops),
    ];
    for (const list of opLists) {
      for (const op of list) {
        ops += 1;
        assert.ok(op.op, `skill ${id} op names an operation`);
        assert.ok(op.kind === 'onetime' || op.kind === 'duration', 'op kind');
        assert.notEqual(labelOf(OP_LABEL, op.op), op.op, `op ${op.op} has a label`);
        if (op.scale) {
          assert.notEqual(labelOf(STAT_LABEL, op.scale), op.scale,
            `stat ${op.scale} has a label`);
        }
      }
    }
    for (const stat of b.stats ?? []) {
      assert.ok(stat.stat, `skill ${id} stat grant names a stat`);
      assert.match(statAmount(stat), /^[+-]?[\d.]+%$|^×[\d.]+$/);
    }
  }
  assert.ok(ops > 0, 'skills carry operations');

  const allOps = Object.values(skills).flatMap((s) => [
    ...(s.behaviour?.hits ?? []).flatMap((h) => h.ops),
    ...(s.behaviour?.triggers ?? []).flatMap((t) => t.ops),
  ]);
  const markers = allOps.filter((o) => o.op === 'MARKER');
  assert.ok(markers.every((m) => m.kind === 'duration' && !m.scale));

  let agreed = 0;
  for (const skill of Object.values(skills)) {
    const damage = (skill.behaviour?.hits ?? []).flatMap((h) => h.ops)
      .filter((o) => (o.op === 'ADD_DAMAGE' || o.op === 'ADD_HEAL') && o.value);
    if (damage.length !== 1) continue;
    for (let lv = 1; lv <= skill.desc.length; lv += 1) {
      const printed = [...skill.desc[lv - 1].matchAll(/>([\d.]+)%</g)].map((m) => m[1]);
      if (printed.length !== 1) continue;
      const [computed] = opAmounts(damage[0], lv, skill.levelPeriod);
      assert.equal(computed, `${printed[0]}%`,
        `${skill.name} Lv${lv}: op says ${computed}, description says ${printed[0]}%`);
      agreed += 1;
    }
  }
  assert.ok(agreed > 0, 'some skill cross-checks its description against its coefficient');

  for (const op of allOps) {
    if (!op.scale && !(op.op in RAW_STAT_PCT)) assert.deepEqual(opAmounts(op, 1, 3), [], `${op.op} shows no amount`);
  }

  for (const op of allOps) {
    for (const shown of detailSummary(op.detail ?? { kind: 'state', values: [] })) {
      assert.doesNotMatch(shown, /^define_|^ch\d{4}_/, `detail shows no raw id: ${shown}`);
    }
  }

  const gated = allOps.filter((o) => o.gate);
  for (const op of gated) {
    const text = gateSummary(op.gate, charData);
    assert.ok(text, `gate ${op.gate.condition} renders`);
    assert.doesNotMatch(text, /^[A-Z_]+$/, `gate ${op.gate.condition} is not a raw constant`);
  }
  const withKit = npcs.filter((c) => c.skillSetGroup && skillGrades(c, charData).length);
  assert.ok(withKit.length > 0, `enemies carry skill sets (${withKit.length})`);
  const enemyOps = withKit.flatMap(
    (c) => skillsAtGrade(c, charData, skillGrades(c, charData).at(-1)))
    .flatMap((s) => (s.behaviour?.hits ?? []).flatMap((h) => h.ops));
  assert.ok(enemyOps.some((o) => o.op === 'ADD_DAMAGE' && o.value),
    'an enemy skill resolves damage with a coefficient');

  const { statTypes, statCaps, loveTitles } = charData;
  for (const [stat, type] of Object.entries(statTypes)) {
    assert.ok(STAT_LABEL[stat], `${stat} has an English label`);
    assert.ok([0, 1, 2].includes(type.display), `${stat} display type`);
  }
  assert.equal(loveTitles.length, statCaps.love, 'a title per affection level');
  assert.ok(loveTitles.every(Boolean), 'every affection level is titled');

  const statted = playable.filter((c) => c.baseStats);
  assert.equal(statted.length, playable.length, 'every playable character has stats');
  for (const c of statted) {
    const grades = statGrades(c, charData);
    assert.deepEqual(grades, grades.filter((g) => g >= c.defaultStar && g <= statCaps.star));
    for (const block of [...Object.values(c.baseStats), ...Object.values(c.levelStats)]) {
      for (const stat of Object.keys(block)) assert.ok(statTypes[stat], `${stat} is known`);
    }
  }

  for (const c of statted) {
    for (const rank of c.loveStats.slice(0, statCaps.love)) {
      for (const [stat, value] of Object.entries(rank)) assert.ok(statTypes[stat] && value > 0, `${c.code} affection raises ${stat}`);
    }
  }

  const sample = playable.find((c) => (c.equipmentSlots ?? []).length);
  const top = statGrades(sample, charData).at(-1);
  const at1 = computeStats(sample, charData, { level: 1, star: top, love: 0, equipment: [] });
  for (const row of at1) {
    assert.equal(row.base, roundStat(row.display, sample.baseStats[top][row.stat] ?? 0));
    assert.equal(row.total, row.base, 'nothing but the base at level 1 with no gear');
  }
  const atMax = computeStats(sample, charData,
    { level: statCaps.level, star: top, love: 0, equipment: [] });
  for (const row of atMax) {
    const grown = (sample.baseStats[top][row.stat] ?? 0)
      + (sample.levelStats[top][row.stat] ?? 0) * (statCaps.level - 1);
    assert.equal(row.base, roundStat(row.display, grown), `${row.stat} at max level`);
  }
  assert.ok(atMax.find((r) => r.stat === 'PHYSICS_ATTACK').base
    > at1.find((r) => r.stat === 'PHYSICS_ATTACK').base);

  assert.deepEqual(
    computeStats(sample, charData, { level: 99999, star: 99, love: 9999, equipment: [] }),
    computeStats(sample, charData,
      { level: statCaps.level, star: statCaps.star, love: statCaps.love, equipment: [] }),
    'level, star and affection are all clamped to the cap');

  const gearSlots = equipmentSlotsOf(sample, equipment);
  for (const slot of gearSlots) {
    assert.ok(slot.tiers.length > 0, `${slot.type} has tiers`);
    for (const tier of slot.tiers) {
      assert.ok(tier.maxLevel > 0, `tier ${tier.tier} has a level cap`);
      for (const option of tier.options) {
        assert.ok(statTypes[option.stat], `${option.stat} is known`);
        assert.ok(['ADDTION', 'MULTIPLICATION'].includes(option.calc), option.calc);
      }
    }
  }
  const loadout = gearSlots.map((s) => ({
    type: s.type, tier: s.tiers.at(-1).tier, level: s.tiers.at(-1).maxLevel,
  }));
  const geared = computeStats(sample, charData,
    { level: statCaps.level, star: top, love: statCaps.love, equipment: loadout });
  const grants = loadout.flatMap((s) => equipmentGrants(charData, s));
  for (const row of geared) {
    const flat = grants.filter((g) => g.stat === row.stat && g.calc === 'ADDTION')
      .reduce((a, g) => a + g.value, 0);
    const rate = grants.filter((g) => g.stat === row.stat && g.calc === 'MULTIPLICATION')
      .reduce((a, g) => a + g.value, 0);
    assert.equal(row.equipment, roundStat(row.display, flat + row.base * rate),
      `${row.stat} equipment term`);
    assert.equal(row.total, Number((row.base + row.equipment + row.love).toPrecision(15)), `${row.stat} total`);
  }
  const infused = Object.values(characters).filter((e) => e.infusion);
  assert.ok(infused.length > 0, 'some characters carry an infusion tree');
  assert.ok(charData.infusion?.material?.ref, 'the surface path names its material');
  for (const entry of infused) {
    for (const path of INFUSION_PATHS) {
      const nodes = infusionNodes(entry, path);
      assert.deepEqual(nodes.map((n) => n.step), nodes.map((_, i) => i + 1),
        `${entry.code} ${path} steps run 1..n`);
      assert.ok(nodes.every((n) => n.cost > 0), `${entry.code} ${path} nodes cost something`);
    }
    assert.ok(entry.infusion.piece?.ref, `${entry.code} deep path names its memory`);
  }
});
