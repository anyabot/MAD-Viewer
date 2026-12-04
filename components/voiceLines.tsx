import { useEffect, useState } from 'react';
import { Center, Spinner, Text, VStack } from '@altterisk/game-hub/ui';
import { Panel, VoiceLineList } from '@altterisk/game-hub';
import { loadVoice, loadVoiceLines, type VoiceLine } from '@/lib/data';
import { gameText, useGameLang } from '@/lib/gameText';
import { pick, useLang, useT, type Lang, type Localized } from '@/lib/i18n';
import { playVoice, type VoiceIndex } from '@/lib/voice';

const SECTION: { key: string; match: (cat: string) => boolean; label: Localized }[] = [
  { key: 'lobby', match: (c) => c.startsWith('lobby_'), label: { en: 'Lobby', ko: '로비', ja: 'ロビー' } },
  { key: 'scene', match: (c) => c === 'affection_lobby' || c === 'desire_lobby', label: { en: 'Affection & Desire lobby', ko: '어펙션·디자이어 로비', ja: 'アフェクション・デザイアのロビー' } },
  { key: 'menu', match: (c) => c.startsWith('outgame_'), label: { en: 'Menus', ko: '메뉴', ja: 'メニュー' } },
  { key: 'battle', match: (c) => c.startsWith('ingame_'), label: { en: 'Battle', ko: '전투', ja: '戦闘' } },
  { key: 'event', match: (c) => c.startsWith('event_'), label: { en: 'Event', ko: '이벤트', ja: 'イベント' } },
];

const WORD: Record<string, Localized> = {
  enter: { en: 'Enter', ko: '입장', ja: '入場' }, touch: { en: 'Touch', ko: '터치', ja: 'タッチ' },
  birthday: { en: 'Birthday', ko: '생일', ja: '誕生日' }, newyear: { en: 'New Year', ko: '새해', ja: 'お正月' },
  valentine: { en: 'Valentine', ko: '발렌타인', ja: 'バレンタイン' }, halloween: { en: 'Halloween', ko: '할로윈', ja: 'ハロウィン' },
  christmas: { en: 'Christmas', ko: '크리스마스', ja: 'クリスマス' }, summer: { en: 'Summer', ko: '여름', ja: '夏' },
  charget: { en: 'Obtained', ko: '획득', ja: '獲得' }, select: { en: 'Selected', ko: '선택', ja: '選択' },
  charlv: { en: 'Level up', ko: '레벨 업', ja: 'レベルアップ' }, skilllv: { en: 'Skill up', ko: '스킬 강화', ja: 'スキル強化' },
  rankup: { en: 'Bond up', ko: '유대 상승', ja: '絆アップ' }, starup: { en: 'Star up', ko: '성급 상승', ja: '★アップ' },
  gift: { en: 'Gift', ko: '선물', ja: 'プレゼント' }, profile: { en: 'Profile', ko: '프로필', ja: 'プロフィール' },
  dispatch: { en: 'Dispatch', ko: '파견', ja: '派遣' }, list: { en: 'List', ko: '목록', ja: '一覧' },
  win: { en: 'Victory', ko: '승리', ja: '勝利' }, lose: { en: 'Defeat', ko: '패배', ja: '敗北' }, die: { en: 'Down', ko: '전투 불능', ja: '戦闘不能' },
  move: { en: 'Move', ko: '이동', ja: '移動' }, skill: { en: 'Skill', ko: '스킬', ja: 'スキル' }, burst: { en: 'Burst', ko: '버스트', ja: 'バースト' },
  shop: { en: 'Shop', ko: '상점', ja: 'ショップ' }, buy: { en: 'Buy', ko: '구매', ja: '購入' }, mission: { en: 'Mission', ko: '미션', ja: 'ミッション' },
  cleared: { en: 'Cleared', ko: '완료', ja: '完了' }, end: { en: 'after the end', ko: '종료 후', ja: '終了後' },
  affection: { en: 'Affection', ko: '어펙션', ja: 'アフェクション' }, desire: { en: 'Desire', ko: '디자이어', ja: 'デザイア' },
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
