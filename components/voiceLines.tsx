import { useEffect, useState } from 'react';
import { Center, Spinner, Text, VStack } from '@altterisk/game-hub/ui';
import { Panel, VoiceLineList } from '@altterisk/game-hub';
import { loadVoice, loadVoiceLines, type VoiceLine } from '@/lib/data';
import { gameText, useGameLang } from '@/lib/gameText';
import { pick, useLang, useT, type Lang, type Localized } from '@/lib/i18n';
import { playVoice, type VoiceIndex } from '@/lib/voice';

const SECTION: { key: string; match: (cat: string) => boolean; label: Localized }[] = [
  { key: 'lobby', match: (c) => c.startsWith('lobby_'), label: { en: 'Lobby', ko: '로비', ja: 'ロビー', zh: '大厅' } },
  { key: 'scene', match: (c) => c === 'affection_lobby' || c === 'desire_lobby', label: { en: 'Affection & Desire lobby', ko: '어펙션·디자이어 로비', ja: 'アフェクション・デザイアのロビー', zh: '好感·欲望大厅' } },
  { key: 'menu', match: (c) => c.startsWith('outgame_'), label: { en: 'Menus', ko: '메뉴', ja: 'メニュー', zh: '菜单' } },
  { key: 'battle', match: (c) => c.startsWith('ingame_'), label: { en: 'Battle', ko: '전투', ja: '戦闘', zh: '战斗' } },
  { key: 'event', match: (c) => c.startsWith('event_'), label: { en: 'Event', ko: '이벤트', ja: 'イベント', zh: '活动' } },
];

const WORD: Record<string, Localized> = {
  enter: { en: 'Enter', ko: '입장', ja: '入場', zh: '入场' }, touch: { en: 'Touch', ko: '터치', ja: 'タッチ', zh: '触摸' },
  birthday: { en: 'Birthday', ko: '생일', ja: '誕生日', zh: '生日' }, newyear: { en: 'New Year', ko: '새해', ja: 'お正月', zh: '新年' },
  valentine: { en: 'Valentine', ko: '발렌타인', ja: 'バレンタイン', zh: '情人节' }, halloween: { en: 'Halloween', ko: '할로윈', ja: 'ハロウィン', zh: '万圣节' },
  christmas: { en: 'Christmas', ko: '크리스마스', ja: 'クリスマス', zh: '圣诞节' }, summer: { en: 'Summer', ko: '여름', ja: '夏', zh: '夏日' },
  charget: { en: 'Obtained', ko: '획득', ja: '獲得', zh: '获得' }, select: { en: 'Selected', ko: '선택', ja: '選択', zh: '选择' },
  charlv: { en: 'Level up', ko: '레벨 업', ja: 'レベルアップ', zh: '升级' }, skilllv: { en: 'Skill up', ko: '스킬 강화', ja: 'スキル強化', zh: '技能强化' },
  rankup: { en: 'Bond up', ko: '유대 상승', ja: '絆アップ', zh: '羁绊提升' }, starup: { en: 'Star up', ko: '성급 상승', ja: '★アップ', zh: '升星' },
  gift: { en: 'Gift', ko: '선물', ja: 'プレゼント', zh: '礼物' }, profile: { en: 'Profile', ko: '프로필', ja: 'プロフィール', zh: '个人资料' },
  dispatch: { en: 'Dispatch', ko: '파견', ja: '派遣', zh: '派遣' }, list: { en: 'List', ko: '목록', ja: '一覧', zh: '列表' },
  win: { en: 'Victory', ko: '승리', ja: '勝利', zh: '胜利' }, lose: { en: 'Defeat', ko: '패배', ja: '敗北', zh: '失败' }, die: { en: 'Down', ko: '전투 불능', ja: '戦闘不能', zh: '阵亡' },
  move: { en: 'Move', ko: '이동', ja: '移動', zh: '移动' }, skill: { en: 'Skill', ko: '스킬', ja: 'スキル', zh: '技能' }, burst: { en: 'Burst', ko: '버스트', ja: 'バースト', zh: '爆发' },
  shop: { en: 'Shop', ko: '상점', ja: 'ショップ', zh: '商店' }, buy: { en: 'Buy', ko: '구매', ja: '購入', zh: '购买' }, mission: { en: 'Mission', ko: '미션', ja: 'ミッション', zh: '任务' },
  cleared: { en: 'Cleared', ko: '완료', ja: '完了', zh: '完成' }, end: { en: 'after the end', ko: '종료 후', ja: '終了後', zh: '结束后' },
  affection: { en: 'Affection', ko: '어펙션', ja: 'アフェクション', zh: '好感' }, desire: { en: 'Desire', ko: '디자이어', ja: 'デザイア', zh: '欲望' },
};
const SKIP = new Set(['lobby', 'outgame', 'ingame', 'event']);

function catLabel(cat: string, lang: Lang): string {
  return cat.split('_').filter((w) => !SKIP.has(w))
    .map((w) => (WORD[w] ? pick(WORD[w], lang) : w)).join(' ');
}

export function VoiceLines({ code }: { code: string }) {
  const t = useT();
  const lang = useLang();
  const gameLang = useGameLang();
  const [lines, setLines] = useState<VoiceLine[] | null>(null);
  const [voice, setVoice] = useState<VoiceIndex | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadVoiceLines().then((d) => setLines(d.characters[code] ?? [])).catch(() => setError(true));
    loadVoice().then(setVoice).catch(() => setVoice(null));
  }, [code]);

  if (error) return <Text color="red.400" fontSize="sm">{t('voiceMissing')}</Text>;
  if (!lines) return <Center py={10}><Spinner /></Center>;

  return (
    <VStack align="stretch" spacing={3}>
      {SECTION.map((section) => {
        const rows = lines.filter((l) => section.match(l.cat));
        if (!rows.length) return null;
        return (
          <Panel key={section.key} title={pick(section.label, lang)} note={String(rows.length)}>
            <VoiceLineList playing={null} lang={gameLang}
              labels={{ play: () => t('storyPlayVoice') }}
              onPlay={(id) => { void playVoice(voice, id); }}
              items={rows.map((line) => ({
                id: line.id,
                tag: catLabel(line.cat, lang),
                text: line.text ? gameText(line.text, gameLang) : undefined,
                available: !!voice?.clips[line.id],
              }))} />
          </Panel>
        );
      })}
    </VStack>
  );
}
