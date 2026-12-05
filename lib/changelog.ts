// Newest release first; `date` is its identity and what the update popup remembers.
import type { Localized } from '@/lib/i18n';

export type ChangeKind = 'unit' | 'scene' | 'feature' | 'fix';

export type ChangeEntry = {
  kind: ChangeKind;
  text: Localized;
  /** Character this line is about, so the release gate can withhold it. */
  code?: string;
};

export type Release = {
  /** ISO date, newest first. Also the key the popup marks as seen. */
  date: string;
  title: Localized;
  entries: ChangeEntry[];
};

export const KIND_LABEL: Record<ChangeKind, Localized> = {
  unit: { en: 'New unit', ko: '신규 파트너', ja: '新パートナー' },
  scene: { en: 'Scene', ko: '시나리오', ja: 'シナリオ' },
  feature: { en: 'Feature', ko: '기능', ja: '機能' },
  fix: { en: 'Fix', ko: '수정', ja: '修正' },
};

export const KIND_ORDER: ChangeKind[] = ['unit', 'scene', 'feature', 'fix'];

export const RELEASES: Release[] = [
  {
    date: '2026-12-05',
    title: { en: 'Japanese and a skill timeline', ko: '일본어와 스킬 타임라인', ja: '日本語とスキルタイムライン' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The site is available in Japanese: pick 日本語 in the top bar. Names, skills and other game text use the game\'s own Japanese.',
          ko: '사이트를 일본어로 이용 가능: 상단 바에서 日本語 선택. 이름, 스킬 등 게임 텍스트는 게임의 일본어 텍스트 사용',
          ja: 'サイトが日本語に対応しました。上部バーで「日本語」を選んでください。名前やスキルなどのゲームテキストはゲーム本来の日本語を使います。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each language has its own address (/ko/, /ja/), so searches find pages in your language. The first visit opens in your browser\'s language, and the language you pick is remembered.',
          ko: '언어마다 별도 주소(/ko/, /ja/) 제공, 검색 결과에서 해당 언어 페이지 노출. 첫 방문 시 브라우저 언어로 열리고, 선택한 언어 기억',
          ja: '言語ごとに専用のアドレス(/ko/、/ja/)を用意し、検索でその言語のページが見つかるようになりました。初回はブラウザの言語で開き、選んだ言語は記憶されます。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill timeline: pick your team and see when each unit starts every skill, when it goes off, and when its projectiles land.',
          ko: '스킬 타임라인: 팀을 고르면 각 유닛의 스킬 시작, 효과 발동, 투사체 적중 시점 표시',
          ja: 'スキルタイムライン: チームを選ぶと、各ユニットのスキル開始、効果の発動、弾の着弾の時点を表示します。',
        },
      },
    ],
  },
  {
    date: '2026-12-03',
    title: { en: 'Gin (Model), 1.13.5 and a new home page', ko: '진(모델), 1.13.5와 새 홈 화면', ja: 'ジン(モデル)、1.13.5と新しいホーム' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0071',
        text: {
          en: 'Gin (Model) added, with her Affection and Desire scenes.',
          ko: '진(모델) 추가, 어펙션·데자이어 장면 포함',
          ja: 'ジン(モデル)を追加。アフェクション・デザイアのシーンを含む。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.13.5 data, including the Under, Cover, Wear event and its story.',
          ko: '1.13.5 데이터 반영, Under, Cover, Wear 이벤트와 스토리 포함',
          ja: '1.13.5のデータ。Under, Cover, Wearイベントとそのストーリーを含む。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Under, Cover, Wear: the lobby chibis of Gin, Victoria, Kitty Bully and Laundry Bot Mk.1 under Event units.',
          ko: 'Under, Cover, Wear: 이벤트 유닛에 진, 빅토리아, 키티 불리, 세탁봇 mk.1 로비 SD 추가',
          ja: 'Under, Cover, Wear: イベントユニットにジン、ヴィクトリア、キティブリー、洗濯ロボMk.1のロビーSDを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Quick search in the top bar (Ctrl+K or /) finds any character, item or page; a keyword query such as role:tank star>=3 lists the characters it matches.',
          ko: '상단 바 빠른 검색(Ctrl+K 또는 /)으로 캐릭터, 아이템, 페이지 검색. role:tank star>=3 같은 키워드로 해당 캐릭터 목록 표시',
          ja: '上部バーのクイック検索（Ctrl+K または /）でキャラクター、アイテム、ページを検索。role:tank star>=3 のようなキーワードで該当キャラクターを一覧表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Characters: the search box takes keywords (element, role, position, division, faction, rarity, artist, voice, skins, is:collected …) with and, or, - and brackets, and shows how it read them.',
          ko: '캐릭터: 검색창에서 키워드(속성, 역할, 포지션, 진영, 소속, 등급, 일러스트, 성우, 스킨, is:collected 등)와 and, or, -, 괄호 사용 가능, 해석된 조건 표시',
          ja: 'キャラクター: 検索欄でキーワード（属性、役割、ポジション、所属、ファクション、等級、イラスト、声優、スキン、is:collected など）と and、or、-、括弧が使え、解釈した条件を表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Search by skill effect, in the list and in quick search: fx:heal, fx:shield, fx:poison, fx:cleanse, buff:atk, debuff:def, cc:stun, burst:shield.',
          ko: '스킬 효과로 검색 (목록과 빠른 검색): fx:heal, fx:shield, fx:poison, fx:cleanse, buff:atk, debuff:def, cc:stun, burst:shield',
          ja: 'スキル効果で検索（一覧とクイック検索）: fx:heal、fx:shield、fx:poison、fx:cleanse、buff:atk、debuff:def、cc:stun、burst:shield。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Home: a scene from the game at the top, quick links, and every section as a card with its own picture.',
          ko: '홈: 상단 게임 장면, 바로가기, 섹션별 이미지 카드',
          ja: 'ホーム: 上部にゲームのシーン、クイックリンク、各セクションを画像付きカードで表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Navigation grouped into Database, Tools and Site, with a sidebar on wide screens that can collapse to icons.',
          ko: '메뉴를 데이터베이스·도구·사이트로 정리, 넓은 화면에서 아이콘으로 접을 수 있는 사이드바',
          ja: 'メニューをデータベース・ツール・サイトに整理。ワイド画面ではアイコンに折りたためるサイドバー。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Hover a character or item link to see a small card with its icon and key facts.',
          ko: '캐릭터·아이템 링크에 마우스를 올리면 아이콘과 주요 정보 카드 표시',
          ja: 'キャラクターやアイテムのリンクにカーソルを合わせると、アイコンと主な情報のカードを表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-30',
    title: { en: 'Chibi viewers', ko: 'SD 뷰어', ja: 'SDビューア' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Tied Together by Fate: Yomi\'s room on the event mission panel, with her pose for each point step behind the sliding doors.',
          ko: '묶고 묶이는 인연: 이벤트 미션 패널에 요미의 방 추가, 포인트 단계별 포즈와 미닫이문 전환',
          ja: '縛り縛られるキズナ: イベントミッションパネルにヨミの部屋を追加。ポイント段階ごとのポーズと襖の切り替え。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Viewer: new Chibi tab with every playable and NPC chibi, and an Event chibi tab with the event box draws, lobby chibis, event units and event pages.',
          ko: '뷰어: 플레이어블·NPC SD 전체를 보는 SD 탭, 이벤트 뽑기·로비 SD·이벤트 유닛·이벤트 페이지를 보는 이벤트 SD 탭 추가',
          ja: 'ビューア: プレイアブル・NPCのSDをすべて見られるSDタブと、イベントガチャ・ロビーSD・イベントユニット・イベントページのイベントSDタブを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event chibi: minigame rigs for Summer WITH MAiD (Claire (Swimsuit) on her surfboard, plus the encounter units, maids and objects) and Nightmare Carnival (Dan Xi (Halloween) in the rhythm game, plus its NPCs).',
          ko: '이벤트 SD: Summer with MAiD 미니게임(서핑보드 위 클레어(수영복), 조우 유닛·메이드·오브젝트)과 Nightmare Carnival 리듬 게임(단희(할로윈), NPC) SD 추가',
          ja: 'イベントSD: MAiDと過ごす夏のミニゲーム（サーフボードに乗ったクレア（水着）、遭遇ユニット・メイド・オブジェクト）とNightmare Carnivalのリズムゲーム（タンキ（ハロウィン）、NPC）のリグを追加。',
        },
      },
    ],
  },
  {
    date: '2026-11-29',
    title: { en: 'Nemesis boss intros', ko: '네메시스 보스 등장 연출', ja: 'ネメシスのボス登場演出' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The Umbra Dei and Marisquerade season pages play the boss entrance cutscene, with the title in the site language.',
          ko: '움브라 데이·마리스커레이드 시즌 페이지에서 보스 등장 연출 재생, 타이틀은 사이트 언어로 표시',
          ja: 'ウンブラ・デイとマリスカレードのシーズンページでボス登場演出を再生。タイトルはサイトの言語で表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-23',
    title: { en: 'Viewer export and summon cutscene controls', ko: '뷰어 내보내기와 호출 연출 조작', ja: 'ビューアの書き出しと呼出演出の操作' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The skin, summon and chibi viewers have separate Record and Save buttons. Videos can be WebM, animated WebP, APNG or GIF, captured live or as one loop. Images can be PNG or WebP, saved at full size or as the current view.',
          ko: '스킨·호출·치비 뷰어에 녹화와 저장 분리: 동영상은 WebM·애니메이션 WebP·APNG·GIF, 실시간 또는 한 루프로 녹화, 이미지는 PNG·WebP, 전체 또는 화면 범위로 저장',
          ja: 'スキン・呼出・SDビューアで録画と保存を分離。動画はWebM・アニメーションWebP・APNG・GIFで、リアルタイムまたは1ループで録画。画像はPNG・WebPで、全体または表示範囲で保存。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The summon cutscene viewer adds scene or clip mode, speed, pause, advance and image save.',
          ko: '호출 연출 뷰어에 장면·클립 모드, 속도, 일시정지, 진행, 이미지 저장 추가',
          ja: '呼出演出ビューアにシーン・クリップモード、速度、一時停止、進む、画像保存を追加。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Chibi recordings keep full quality.',
          ko: '치비 녹화 화질 저하 수정',
          ja: 'SDの録画画質の低下を修正。',
        },
      },
    ],
  },
  {
    date: '2026-11-19',
    title: { en: 'Yomi and 1.12.4', ko: '요미와 1.12.4', ja: 'ヨミと1.12.4' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0003',
        text: {
          en: 'Yomi added, with her Affection and Desire scenes.',
          ko: '요미 추가, 어펙션·데자이어 장면 포함',
          ja: 'ヨミを追加。アフェクション・デザイアのシーンを含む。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.12.4 data.',
          ko: '1.12.4 데이터 반영',
          ja: '1.12.4のデータ。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The home page lists events in their exchange phase and quest events. The rewards page links each quest set.',
          ko: '홈에 교환 기간 이벤트와 퀘스트 이벤트 표시, 보상 페이지에 퀘스트 세트 링크',
          ja: 'ホームに交換期間中のイベントとクエストイベントを表示。報酬ページから各クエストセットにリンク。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Scenes stop the voice when the script says to.',
          ko: '장면 스크립트의 보이스 정지 반영',
          ja: 'シーンのスクリプトに従ってボイスを停止。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The formula and DPS pages cap the damage bonus against negative Defense the way the game does.',
          ko: '공식·DPS 페이지에서 음수 방어력 대상 피해 보너스를 게임과 같이 상한 적용',
          ja: '計算式・DPSページで、マイナス防御力の対象へのダメージボーナスにゲームと同じ上限を適用。',
        },
      },
    ],
  },
  {
    date: '2026-11-16',
    title: { en: 'Line order tab', ko: '배치 순서 탭', ja: '配置順タブ' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The character list adds a Line order tab, linked from the line order popup on character pages.',
          ko: '캐릭터 목록에 배치 순서 탭 추가, 캐릭터 페이지의 배치 순서 팝업에서 연결',
          ja: 'キャラクター一覧に配置順タブを追加。キャラクターページの配置順ポップアップからリンク。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Planner units can be completed from held items even when other units have priority.',
          ko: '플래너에서 다른 유닛이 우선이어도 보유 재료로 유닛 완료 가능',
          ja: 'プランナーで他のユニットが優先でも、所持素材でユニットを完了可能に。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Thousand Miles shows its repeat-hit bonus only on a unit the cast has already hit.',
          ko: 'Thousand Miles의 반복 타격 보너스를 이미 맞은 유닛에만 표시',
          ja: 'Thousand Milesの連続ヒットボーナスを、すでに命中したユニットにのみ表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-13',
    title: { en: 'Clearer skill text', ko: '더 명확한 스킬 설명', ja: 'より明確なスキル説明' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Skill text names the caster on shared buffs and reads stack thresholds and wave-start passives. It lists the skills an attack trigger counts and gives unnamed trigger skills and marks readable names.',
          ko: '스킬 설명에 공유 버프의 시전자, 중첩 조건, 웨이브 시작 패시브, 공격 트리거가 세는 스킬 표시, 이름 없는 트리거 스킬·표식에 이름 부여',
          ja: 'スキル説明で共有バフの発動者、スタック条件、WAVE開始時のパッシブ、攻撃トリガーが数えるスキルを表示し、名前のないトリガースキルやマークに名前を付与。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Spirit link explains that overflow damage passes to the linked ally.',
          ko: '영혼 결속이 초과 피해를 연결된 아군에게 넘기는 효과임을 설명',
          ja: '魂の結束が、超過ダメージを結ばれた味方に渡す効果であることを説明。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'On touch screens, member lists open on tap.',
          ko: '터치 화면에서 소속 목록이 탭으로 열리도록 수정',
          ja: 'タッチ画面で所属メンバーの一覧がタップで開くように修正。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Kouchou (Halloween)\'s first skill targets the enemy with the highest physical attack.',
          ko: '홍접(할로윈) 1스킬이 물리 공격력이 가장 높은 적을 대상으로 지정',
          ja: 'コウチョウ（ハロウィン）のスキル1が物理攻撃力の最も高い敵を対象にするように修正。',
        },
      },
    ],
  },
  {
    date: '2026-11-09',
    title: { en: 'Story theatre mode', ko: '스토리 전체 화면', ja: 'ストーリーのシアターモード' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The story player adds a theatre mode and renders at your screen\'s pixel density.',
          ko: '스토리 플레이어에 전체 화면 모드 추가, 화면 해상도에 맞춰 렌더링',
          ja: 'ストーリープレイヤーにシアターモードを追加し、画面のピクセル密度で描画。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story fades, effects, shapes, tints and emotes now match the game.',
          ko: '스토리의 페이드, 효과, 도형, 색조, 이모트를 게임과 동일하게 표현',
          ja: 'ストーリーのフェード、エフェクト、図形、色調、エモートをゲームと同じ表現に。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The DPS comparison counts a hit that skips repeat targets once per target.',
          ko: 'DPS 비교에서 중복 대상 제외 타격을 대상별 1회로 계산',
          ja: 'DPS比較で、同じ対象を除外するヒットを対象ごとに1回として計算。',
        },
      },
    ],
  },
  {
    date: '2026-11-07',
    title: { en: 'Stacking rules and Halloween side stories', ko: '중첩 규칙과 할로윈 외전', ja: 'スタックのルールとハロウィンのサイドストーリー' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The DPS comparison stacks buffs and damage over time the way the game does. Skill details show each effect\'s stacking rule.',
          ko: 'DPS 비교에 게임과 같은 버프·지속 피해 중첩 적용, 스킬 상세에 효과별 중첩 규칙 표시',
          ja: 'DPS比較でバフと継続ダメージをゲームと同じようにスタック。スキル詳細に効果ごとのスタックルールを表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The Nightmare Carnival event page adds map chibis and lists each Halloween side story with its ghosts.',
          ko: 'Nightmare Carnival 이벤트 페이지에 맵 치비 추가, 할로윈 외전별 유령 표시',
          ja: 'Nightmare Carnivalのイベントページにマップのちびキャラを追加し、ハロウィンのサイドストーリーごとに幽霊を表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-06',
    title: { en: 'Activity Log and readable skill details', ko: '활동 일지와 스킬 상세 개선', ja: '活動日誌とわかりやすいスキル詳細' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The story page adds the Activity Log side stories.',
          ko: '스토리 페이지에 활동 일지 외전 추가',
          ja: 'ストーリーページに活動日誌のサイドストーリーを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill text resolves hidden markers and names every state. It shows fixed critical chances, ranges, hit counts, and whether a multi-hit value repeats per hit or is split across hits.',
          ko: '스킬 설명에서 숨은 표식 해석, 모든 상태 이름, 고정 치명 확률, 범위, 타격 수, 다단 타격 수치의 타격별 반복·분할 여부 표시',
          ja: 'スキル説明で隠しマークを解釈し、すべての状態に名前を表示。固定の会心率、範囲、ヒット数、多段ヒットの数値がヒットごとに繰り返すか分割されるかを表示。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The viewer\'s store switch and camera modes respond to clicks again.',
          ko: '뷰어의 스토어 전환과 카메라 모드 버튼 클릭 수정',
          ja: 'ビューアのストア切り替えとカメラモードがクリックに反応するよう修正。',
        },
      },
    ],
  },
  {
    date: '2026-11-05',
    title: { en: 'Dan Xi (Halloween) and Nightmare Carnival', ko: '단희(할로윈)와 Nightmare Carnival', ja: 'タンキ（ハロウィン）とNightmare Carnival' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0069',
        text: {
          en: 'Dan Xi (Halloween) added, with her Affection and Desire scenes.',
          ko: '단희(할로윈) 추가, 어펙션·데자이어 장면 포함',
          ja: 'タンキ（ハロウィン）を追加。アフェクション・デザイアのシーンを含む。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.11.6 data: the Nightmare Carnival event, with the 11/5 patch\'s talisman touch fix and new reaction clips.',
          ko: '1.11.6 데이터: Nightmare Carnival 이벤트, 11/5 패치의 부적 터치 수정과 신규 반응 클립',
          ja: '1.11.6のデータ: Nightmare Carnivalイベント、11/5パッチの護符タッチ修正と新しいリアクションクリップ。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The rhythm minigame\'s event page shows its song art and titles.',
          ko: '리듬 미니게임 이벤트 페이지에 곡 아트와 제목 표시',
          ja: 'リズムミニゲームのイベントページに曲のアートとタイトルを表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Infinity Archive opens on the season that is running or next. Seasons list Basic and the live ones first, and each season has its own link.',
          ko: '인피니티 아카이브를 진행 중 또는 다음 시즌으로 표시, 기본·진행 중 시즌 우선 정렬, 시즌별 링크',
          ja: 'インフィニティ・アーカイブを開催中または次のシーズンで表示。ベーシックと開催中のシーズンを先に並べ、シーズンごとにリンク。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'A Planner row shows its completion from unsaved edits.',
          ko: '플래너 행에 저장 전 수정 내용의 완료 상태 표시',
          ja: 'プランナーの行に、保存前の編集内容での完了状態を表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-03',
    title: { en: 'Stat comparison and equipment use', ko: '스탯 비교와 장비 사용 현황', ja: 'ステータス比較と装備の使用状況' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Character list tabs, each with its own link: the list, Stat comparison and Equipment use, all sharing the same filters.',
          ko: '캐릭터 목록에 탭 추가, 탭별 링크 제공: 목록, 스탯 비교, 장비 사용 현황. 필터는 모든 탭에 공통 적용',
          ja: 'キャラクター一覧にタブを追加（タブごとにリンク）: 一覧、ステータス比較、装備の使用状況。フィルターはすべてのタブで共通。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stat comparison: set one level, star, equipment, affection and infusion for every unit, then sort any stat. Share a link to your exact setup, such as the lowest Defense among tanks.',
          ko: '스탯 비교: 모든 유닛에 같은 레벨·성급·장비·호감도·인퓨전을 적용하고 스탯별로 정렬. 탱커 중 방어력 최저처럼 현재 설정을 링크로 공유 가능',
          ja: 'ステータス比較: 全ユニットに同じレベル・★・装備・好感度・晟力注入を設定し、任意のステータスで並び替え。タンクの中で最も低い防御力など、現在の設定をリンクで共有可能。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Equipment use: which characters use each of the 12 equipment types, and the three types each character uses.',
          ko: '장비 사용 현황: 12종 장비별 사용 캐릭터와 캐릭터별 장비 3종 표시',
          ja: '装備の使用状況: 12種類の装備ごとに使うキャラクターと、キャラクターごとに使う装備3種類を表示。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Pages no longer jump on load for Korean and returning visitors.',
          ko: '한국어 사용자와 재방문자의 페이지 로딩 시 화면 밀림 수정',
          ja: '韓国語ユーザーと再訪問ユーザーで読み込み時に画面がずれる問題を修正。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'A notice appears when the Google Drive sign-in expires.',
          ko: 'Google 드라이브 로그인 만료 시 알림 표시',
          ja: 'Googleドライブのログイン期限切れ時に通知を表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-02',
    title: { en: 'Google Drive sync and a rebuilt DPS comparison', ko: 'Google 드라이브 동기화와 DPS 비교 개편', ja: 'Googleドライブ同期とDPS比較の刷新' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Sync your planner, collection and parties between devices through your own Google Drive.',
          ko: '플래너, 컬렉션, 파티를 내 Google 드라이브로 기기 간 동기화',
          ja: 'プランナー、コレクション、パーティを自分のGoogleドライブで端末間同期。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison now simulates the fight cast by cast, with star, skill, burst and equipment tier and level, plus fight length.',
          ko: 'DPS 비교를 시전 단위 시뮬레이션으로 개편, 성급·스킬·버스트·장비 등급과 레벨, 전투 시간 선택 가능',
          ja: 'DPS比較を発動単位のシミュレーションに刷新。★、スキル、バースト、装備のティアとレベル、戦闘時間を選択可能。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison counts passive triggers, follow-up skills, skill variants, stacking buffs, on-hit and on-crit procs, repeating effects and summons, listing passive and summon damage per unit.',
          ko: 'DPS 비교에 패시브 발동, 추가 스킬, 스킬 변형, 버프 중첩, 타격·치명 발동, 반복 효과, 소환수 반영, 유닛별 패시브·소환수 피해 표시',
          ja: 'DPS比較でパッシブ発動、追加スキル、スキルの変化、バフのスタック、命中時・会心時の発動、繰り返し効果、召喚を反映し、ユニットごとにパッシブと召喚のダメージを表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison rotation modes: full fight, opening then loop without burst, opening only, loop only or burst only.',
          ko: 'DPS 비교 사이클 선택: 전체, 버스트 없이 시작 후 루프, 시작만, 루프만, 버스트만',
          ja: 'DPS比較のローテーションモード: 全体、バーストなしで開始後ループ、開始のみ、ループのみ、バーストのみ。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill details show flat buff amounts that were missing, such as Evasion and damage reduction.',
          ko: '스킬 상세에서 누락되었던 회피, 받는 피해 감소 등의 수치 표시',
          ja: 'スキル詳細で、欠けていた回避や被ダメージ軽減などの固定値バフを表示。',
        },
      },
    ],
  },
  {
    date: '2026-11-01',
    title: { en: 'Story player', ko: '스토리 플레이어', ja: 'ストーリープレイヤー' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Story scene player: play released main and event stories with backgrounds, characters, music, sound effects, motion, emotes, screen effects, choices and the game\'s text layout.',
          ko: '스토리 플레이어 추가: 공개된 메인·이벤트 스토리를 배경, 캐릭터, 음악, 효과음, 동작, 이모트, 화면 효과, 선택지, 게임 텍스트 배치로 재생',
          ja: 'ストーリーのシーンプレイヤー: 公開済みのメイン・イベントストーリーを背景、キャラクター、音楽、効果音、モーション、エモート、画面効果、選択肢、ゲームのテキスト配置で再生。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story battles play as their full sequence, with battle lines, in-battle scripts and battle music.',
          ko: '스토리 전투를 전체 진행 순서대로 재생, 전투 대사와 전투 중 스크립트, 전투 음악 포함',
          ja: 'ストーリーの戦闘を戦闘中のセリフ、戦闘内スクリプト、戦闘BGMを含めて全体の流れ通りに再生。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage enemies open in a popup, with their rotation skills clickable.',
          ko: '스테이지 적 정보를 팝업으로 표시, 스킬 순서의 스킬을 눌러 확인 가능',
          ja: 'ステージの敵をポップアップで表示し、ローテーションのスキルをクリックで確認可能に。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Planner routes can swap a stage for an equivalent one in the same chapter.',
          ko: '플래너 경로에서 같은 챕터의 동등한 스테이지로 교체 가능',
          ja: 'プランナーのルートで、同じ章の同等のステージに入れ替え可能に。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill text names trigger marks after the passive that reads them, and placeholder equipment tiers are gone.',
          ko: '스킬 설명의 발동 표식을 해당 패시브 이름으로 표시, 임시 장비 단계 제거',
          ja: 'スキル説明の発動マークを、それを読むパッシブの名前で表示し、仮の装備ティアを削除。',
        },
      },
    ],
  },
  {
    date: '2026-10-31',
    title: { en: 'Scene playback rebuilt', ko: '장면 재생 개편', ja: 'シーン再生の刷新' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Desire and Affection scenes now follow the game\'s own playback, including returning to idle after each reaction.',
          ko: '데자이어·어펙션 장면을 게임과 같은 방식으로 재생, 반응 후 대기 동작 복귀 포함',
          ja: 'デザイア・アフェクションのシーンをゲーム本来の再生方法に。リアクション後の待機への復帰も含む。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Chibis gallery adds the ascended sprites of the Halloween ghosts.',
          ko: '치비 갤러리에 할로윈 유령의 승천 스프라이트 추가',
          ja: 'SDギャラリーにハロウィンの幽霊の成仏スプライトを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The old GitHub Pages address now redirects to mad.altterisk.cc.',
          ko: '기존 GitHub Pages 주소를 mad.altterisk.cc로 자동 연결',
          ja: '旧GitHub Pagesのアドレスをmad.altterisk.ccへ転送。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Planner clear list opens one chapter at a time.',
          ko: '플래너 클리어 목록에서 챕터를 하나씩 열도록 변경',
          ja: 'プランナーのクリア一覧で章を1つずつ開くように変更。',
        },
      },
    ],
  },
  {
    date: '2026-10-30',
    title: { en: 'Cleaner links', ko: '간결한 링크', ja: 'すっきりしたリンク' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Character and event pages have their own short links.',
          ko: '캐릭터·이벤트 페이지에 전용 짧은 링크 제공',
          ja: 'キャラクター・イベントページに専用の短いリンク。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Character member popups open below their button on phones, so they stay on screen.',
          ko: '휴대폰에서 캐릭터 소속 팝업이 버튼 아래에 열려 화면을 벗어나지 않도록 수정',
          ja: 'スマートフォンでキャラクターの所属メンバーのポップアップがボタンの下に開き、画面からはみ出さないよう修正。',
        },
      },
    ],
  },
  {
    date: '2026-10-26',
    title: { en: 'Video capture fix', ko: '영상 녹화 수정', ja: '動画録画の修正' },
    entries: [
      {
        kind: 'fix',
        text: {
          en: 'Video capture in Chrome records takes that have no sound playing.',
          ko: 'Chrome에서 소리가 재생되지 않는 장면도 영상 녹화 가능',
          ja: 'Chromeで音が鳴っていないシーンも動画で録画可能に。',
        },
      },
    ],
  },
  {
    date: '2026-10-24',
    title: { en: 'Summon simulator', ko: '호출 시뮬레이터', ja: '呼出シミュレーター' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Summon simulator with the game\'s rates, the summon cutscene and pull statistics.',
          ko: '호출 시뮬레이터 추가: 게임 확률, 호출 연출, 호출 통계',
          ja: 'ゲームの確率、呼出演出、呼出統計付きの呼出シミュレーター。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill conditions name their states in the site language, without stray colour tags.',
          ko: '스킬 조건의 상태 이름을 사이트 언어로 표시, 색상 태그 노출 수정',
          ja: 'スキル条件の状態名をサイトの言語で表示し、色タグが表示される問題を修正。',
        },
      },
    ],
  },
  {
    date: '2026-10-23',
    title: { en: 'Spoiler setting and scene improvements', ko: '스포일러 설정과 장면 개선', ja: 'ネタバレ設定とシーンの改善' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Spoiler setting: unreleased units and content that has not started stay hidden until you choose to show them.',
          ko: '스포일러 설정 추가: 미출시 유닛과 시작 전 콘텐츠를 직접 표시하기 전까지 숨김',
          ja: 'ネタバレ設定: 未実装のユニットと開始前のコンテンツは、表示を選ぶまで非表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Scenes gain an Advance button, and play their commands, voices and reaction fades as the game does.',
          ko: '장면에 진행 버튼 추가, 명령·보이스·반응 페이드를 게임과 같이 재생',
          ja: 'シーンに進むボタンを追加し、命令・ボイス・リアクションのフェードをゲームと同じように再生。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Readable skill text is more natural.',
          ko: '쉬운 스킬 설명을 더 자연스럽게 개선',
          ja: 'わかりやすいスキル説明をより自然に。',
        },
      },
    ],
  },
  {
    date: '2026-10-22',
    title: { en: 'Kouchou (Halloween), Party, readable skills and battle tools', ko: '홍접(할로윈), 파티, 쉬운 스킬 설명과 전투 도구', ja: 'コウチョウ（ハロウィン）、パーティ、わかりやすいスキル説明と戦闘ツール' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0075',
        text: {
          en: 'Kouchou (Halloween) added, with her Affection and Desire scenes, mini rig and voice.',
          ko: '홍접(할로윈) 추가, 어펙션·데자이어 장면과 미니 캐릭터, 보이스 포함',
          ja: 'コウチョウ（ハロウィン）を追加。アフェクション・デザイアのシーン、ミニリグ、ボイスを含む。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.10.3 data: new standing rigs (including Yomi and the Halloween aberrant spirits), event stages, story and enemies.',
          ko: '1.10.3 데이터: 신규 스탠딩(요미, 할로윈 원령 등), 이벤트 스테이지, 스토리, 적 추가',
          ja: '1.10.3のデータ: 新しい立ち絵リグ（ヨミ、ハロウィンの怨霊など）、イベントステージ、ストーリー、敵。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Party page: save teams for Conquest, Arena and Nemesis groups, share them as a code and save them as an image.',
          ko: '파티 페이지 추가: 작전·아레나·네메시스 그룹별 팀 저장, 코드로 공유, 이미지 저장',
          ja: 'パーティページ: 制覇・アリーナ・ネメシスのグループ別にチームを保存し、コードで共有、画像で保存。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skills read in plain language, with a switch between Readable, In-game buffs and Game details.',
          ko: '스킬을 쉬운 설명으로 표시, 쉬운 설명·게임 버프 정보·상세 데이터 전환 가능',
          ja: 'スキルをわかりやすい言葉で表示。わかりやすい説明・ゲーム内バフ情報・詳細データを切り替え可能。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill details: when each hit fires, how damage splits across hits, proc chances, where dashes land, and each part of a multi-effect buff with its own value.',
          ko: '스킬 상세: 타격 발동 시점, 타격별 피해 비율, 발동 확률, 돌진 착지 위치, 복합 버프의 효과별 수치 표시',
          ja: 'スキル詳細: 各ヒットの発動タイミング、ヒットごとのダメージ配分、発動確率、突進の着地点、複合バフの効果ごとの数値。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison: expected damage and healing per second of each unit against a target’s defence, evasion and other stats, including skill conditions.',
          ko: 'DPS 비교 페이지 추가: 대상의 방어·회피 등 스탯에 따른 유닛별 초당 피해·치유 기대값, 스킬 조건 반영',
          ja: 'DPS比較: 対象の防御・回避などのステータスに対するユニットごとの秒間ダメージ・回復の期待値。スキル条件も反映。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle field guide: field size, start positions, where units stop to attack and hit radius, with an AoE checker linked from every area skill.',
          ko: '전장 가이드 추가: 전장 크기, 시작 위치, 공격 정지 위치와 피격 반경, 범위 스킬에서 바로 여는 범위 확인 도구',
          ja: '戦場ガイド: 戦場の大きさ、開始位置、攻撃のために止まる位置と当たり判定の半径。範囲スキルから開ける範囲チェッカー付き。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stages and Nemesis: boss skill rotations with their conditions, room summaries, and enemy size and stationary badges.',
          ko: '스테이지·네메시스: 보스 스킬 순서와 조건, 구역 요약, 적 크기·이동 안 함 표시',
          ja: 'ステージとネメシス: 条件付きのボスのスキルローテーション、エリアの概要、敵のサイズと移動しないバッジ。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Character pages show line order, approach distance and hit radius.',
          ko: '캐릭터 페이지에 배치 순서, 접근 거리, 피격 반경 표시',
          ja: 'キャラクターページに配置順、接近距離、当たり判定の半径を表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Planner: choose the route (Greedy or Fewest runs), use selection boxes, and trade lower skill materials up.',
          ko: '플래너: 경로 선택(탐욕·최소 주행), 선택 상자 사용, 하위 스킬 재료 상위 교환',
          ja: 'プランナー: ルートの選択（貪欲法・最少周回）、選択ボックスの使用、下位のスキル素材を上位に交換。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Mini viewer records video; the skin viewer camera can be locked so drags reach the character.',
          ko: '미니 뷰어 영상 녹화 추가, 스킨 뷰어 카메라 고정으로 드래그가 캐릭터에 전달',
          ja: 'ミニビューアで動画録画。スキンビューアのカメラを固定してドラッグをキャラクターに届けられるように。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event pages show attendance rewards and draw bonuses.',
          ko: '이벤트 페이지에 출석 보상과 누적 뽑기 보상 표시',
          ja: 'イベントページにログイン報酬と累計ガチャ報酬を表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story-only characters are named in Korean and English, including Hiyori, Dorothea and the Academy Cadets.',
          ko: '스토리 전용 캐릭터 이름을 한국어·영어로 표시 (히요리, 도로테아, 아카데미 생도 등)',
          ja: 'ストーリー専用キャラクターの名前を韓国語・英語で表示（ヒヨリ、ドロテア、アカデミー生徒など）。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Yomi shows her own portrait; emotes sit in the right place; Claire’s mini cut-in camera fixed.',
          ko: '요미 초상화 수정, 이모트 위치 수정, 클레어 미니 컷인 카메라 수정',
          ja: 'ヨミの肖像を修正、エモートの位置を修正、クレアのミニカットインのカメラを修正。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Unreleased units show their level-1 stats, marked as subject to change.',
          ko: '미출시 유닛의 1레벨 스탯 표시, 변경될 수 있음을 안내',
          ja: '未実装ユニットのレベル1のステータスを、変更の可能性ありとして表示。',
        },
      },
    ],
  },
  {
    date: '2026-10-16',
    title: { en: 'Artists, battle formulas and enemy stats', ko: '일러스트레이터, 전투 공식, 적 스탯', ja: 'イラストレーター、戦闘の計算式、敵のステータス' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Stage enemies show their stats at the wave level, with a level slider.',
          ko: '스테이지 적의 웨이브 레벨 기준 스탯 표시, 레벨 조절 가능',
          ja: 'ステージの敵をWAVEのレベルでのステータスで表示し、レベルスライダーで調整可能に。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Mini skill cut-ins: the full-screen backdrop (mist, vortex, transitions) now plays; effects follow the bones they are attached to (Isabel’s eye glow now sits on her eyes); glows blend additively; 3D effect meshes draw as meshes.',
          ko: '미니 스킬 컷인: 전체 화면 배경 이펙트(안개, 소용돌이, 전환) 재생, 이펙트가 연결된 본을 따라감(이사벨의 눈 이펙트 위치 수정), 빛 이펙트 가산 혼합, 3D 이펙트 메시 표시',
          ja: 'ミニスキルカットイン: 全画面の背景エフェクト（霧、渦、トランジション）を再生。エフェクトが付いたボーンに追従（イザベルの目の光が目の位置に）。光は加算合成。3Dエフェクトのメッシュをメッシュとして描画。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Mini skill cut-ins now use the game’s own cut-in camera (zoom and pan), so the character and effects are framed as in game; full-screen effects and particle sizes follow the game’s scaling; glow sprites keep the game’s on-screen angle.',
          ko: '미니 스킬 컷인이 게임의 컷인 카메라(확대·이동)를 그대로 사용해 캐릭터와 이펙트가 게임과 같은 구도로 표시, 전체 화면 이펙트와 파티클 크기도 게임 기준으로 적용, 발광 스프라이트가 게임과 같은 화면 각도를 유지',
          ja: 'ミニスキルカットインがゲームのカットインカメラ（ズーム・パン）を使うようになり、キャラクターとエフェクトがゲームと同じ構図に。全画面エフェクトとパーティクルのサイズもゲームのスケールに準拠し、光のスプライトはゲームと同じ画面上の角度を保つ。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Affection and Desire scenes hold each voiced line until its voice ends, so lines no longer skip and voices are no longer cut off.',
          ko: '애정·욕망 씬에서 음성이 있는 대사는 음성이 끝날 때까지 유지되어 대사 건너뜀과 음성 끊김 수정',
          ja: 'アフェクション・デザイアのシーンで、ボイス付きのセリフはボイスが終わるまで表示され、セリフの飛ばしやボイスの途切れを修正。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Affection scenes lip-sync: the mouth opens and closes with the voice, as in game.',
          ko: '애정 씬 립싱크: 게임과 같이 음성에 맞춰 입이 움직임',
          ja: 'アフェクションのシーンでリップシンク: ゲームと同じくボイスに合わせて口が動く。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Enemies whose attribute a wave overrides now show the overridden attribute.',
          ko: '웨이브에서 속성이 변경되는 적의 속성 표시 수정',
          ja: 'WAVEで属性が上書きされる敵に、上書き後の属性を表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle formulas page: how a hit is resolved — evasion, critical, defence, penetration, attribute, damage reduction, level gap, damage over time, healing and status chances.',
          ko: '전투 공식 페이지 추가: 회피, 치명, 방어, 관통, 속성, 피해 감소, 레벨 차이, 지속 피해, 치유, 상태 이상 확률 계산 방식',
          ja: '戦闘の計算式ページ: 回避、会心、防御、貫通、属性、被ダメージ軽減、レベル差、継続ダメージ、回復、状態異常確率による1ヒットの決まり方。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Less-used pages moved under Etc. in the top bar.',
          ko: '자주 쓰지 않는 페이지는 상단 메뉴의 기타로 이동',
          ja: 'あまり使わないページを上部バーの「その他」に移動。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Artists page: every credited illustrator with their pixiv, X and other links, and the characters they drew. The artist on a character page links to it.',
          ko: '일러스트레이터 페이지 추가: 참여 일러스트레이터별 pixiv·X 등 링크와 담당 캐릭터. 캐릭터 페이지의 일러스트레이터에서 바로 이동',
          ja: 'イラストレーターページ: クレジットされたイラストレーターごとのpixiv・Xなどのリンクと担当キャラクター。キャラクターページのイラストからリンク。',
        },
      },
    ],
  },
  {
    date: '2026-10-14',
    title: { en: 'Nemesis, Arena, rewards and shops', ko: '네메시스, 아레나, 보상과 상점', ja: 'ネメシス、アリーナ、報酬とショップ' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Nemesis lists every season, past and upcoming: best-score, final-tier and mission rewards, and the boss effects of each zone. What repeats between seasons shows once, with the differences behind a chevron.',
          ko: '네메시스 전 시즌(지난·예정 포함) 표시: 최고 점수·최종 티어·미션 보상과 구역별 보스 효과. 시즌 간 반복되는 내용은 한 번만, 차이는 펼쳐서 확인',
          ja: 'ネメシスで過去・予定を含む全シーズンを表示: 最高スコア・最終ティア・ミッションの報酬と、ゾーンごとのボス効果。シーズン間で共通の内容は1回だけ表示し、違いは開いて確認。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Arena added under Events & Stages: every season on one page, with its season effects, tiers, and in-season and season-end rewards.',
          ko: '이벤트·스테이지에 아레나 추가: 모든 시즌을 한 페이지에서 시즌 효과, 티어, 시즌 중·시즌 종료 보상과 함께 표시',
          ja: 'イベント・ステージにアリーナを追加: 全シーズンを1ページで、シーズン効果、ティア、シーズン中とシーズン終了の報酬付きで表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Shop page: Normal, Memory, Nemesis, Arena, Exchange, mileage and event shops, with prices, purchase limits and the next reset time.',
          ko: '상점 페이지 추가: 일반·메모리·네메시스·아레나·교환·마일리지·이벤트 상점의 가격, 구매 제한, 다음 초기화 시간',
          ja: 'ショップページ: 一般・メモリー・ネメシス・アリーナ・交換・マイレージ・イベントのショップの価格、購入制限、次回リセット時刻。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Rewards page: daily quests, achievements, event missions and the support passes, with every reward.',
          ko: '보상 페이지 추가: 일일 퀘스트, 업적, 이벤트 미션, 지원 패스와 각 보상',
          ja: '報酬ページ: デイリークエスト、実績、イベントミッション、サポートパスとそのすべての報酬。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'An event in its last week shows as Exchange only: its stages have closed and only the shop still takes the event currency.',
          ko: '마지막 주의 이벤트는 "교환만 가능"으로 표시: 스테이지는 종료되고 상점에서만 이벤트 재화 사용 가능',
          ja: '最終週のイベントは「交換のみ」と表示: ステージは終了し、ショップでのみイベント通貨を使える。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'MochiTalk tab on character pages: bond chats, Bond Stories and their unlock rewards.',
          ko: '캐릭터 페이지에 모찌톡 탭 추가: 인연 대화, 인연 스토리와 해금 보상',
          ja: 'キャラクターページにもちトークタブ: 絆トーク、絆ストーリーと解放報酬。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Jukebox: play every BGM track in the game.',
          ko: '주크박스 추가: 게임의 모든 BGM 재생',
          ja: 'ジュークボックス: ゲーム内のすべてのBGMを再生。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Affection scenes play their voice lines.',
          ko: '어펙션 장면에서 보이스 재생',
          ja: 'アフェクションのシーンでボイスを再生。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Max and Min buttons set a character’s levels in one click.',
          ko: '최대·최소 버튼으로 캐릭터 레벨을 한 번에 설정',
          ja: '最大・最小ボタンでキャラクターのレベルをワンクリックで設定。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Viewer: drag zones are drawn in a different colour from tap zones, and the info box on the canvas can be turned off.',
          ko: '뷰어: 드래그 영역을 터치 영역과 다른 색으로 표시, 캔버스 정보 박스 숨기기 가능',
          ja: 'ビューア: ドラッグ範囲をタップ範囲と別の色で表示し、キャンバス上の情報ボックスを非表示にできるように。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Breadcrumbs on stage pages; the stage search and the character page tab are kept in the link.',
          ko: '스테이지 페이지에 경로 표시, 스테이지 검색어와 캐릭터 페이지 탭을 링크에 유지',
          ja: 'ステージページにパンくずリスト。ステージの検索語とキャラクターページのタブをリンクに保持。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Story text shows its emphasis and furigana; leftover formatting tags are gone.',
          ko: '스토리 텍스트의 강조·루비 표시, 남아 있던 서식 태그 제거',
          ja: 'ストーリーのテキストで強調とルビを表示し、残っていた書式タグを削除。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skins, voice and music fall back to a second source when the first fails to load.',
          ko: '스킨·보이스·음악이 첫 번째 경로에서 불러오지 못하면 두 번째 경로로 재시도',
          ja: 'スキン・ボイス・音楽が最初の取得先で読み込めない場合、2つ目の取得先を使う。',
        },
      },
    ],
  },
  {
    date: '2026-10-09',
    title: { en: 'Home, events, story and items', ko: '홈, 이벤트, 스토리와 아이템', ja: 'ホーム、イベント、ストーリーとアイテム' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Home page with what is running now: events, pickup banners and seasonal content, with countdowns. The viewer moved to its own page; old links still work.',
          ko: '진행 중인 이벤트·픽업 배너·시즌 콘텐츠와 남은 시간을 보여주는 홈 추가. 뷰어는 별도 페이지로 이동했으며 기존 링크도 그대로 열립니다.',
          ja: '開催中のイベント、ピックアップ呼出、シーズンコンテンツを残り時間付きで表示するホーム。ビューアは専用ページに移動し、以前のリンクもそのまま開けます。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A page for each event: its story, bonus partners with their drop bonus, and the exchange shop or draw steps.',
          ko: '이벤트별 페이지 추가: 스토리, 보너스 파트너와 드롭 보너스, 교환 상점 또는 뽑기 단계',
          ja: 'イベントごとのページ: ストーリー、ボーナスパートナーとドロップボーナス、交換ショップまたはガチャの段階。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story reader: main, event and Nemesis story as text.',
          ko: '스토리 열람: 메인·이벤트·네메시스 스토리를 텍스트로 제공',
          ja: 'ストーリーリーダー: メイン・イベント・ネメシスのストーリーをテキストで。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Item list and item pages: where each item comes from, what uses it, and your Planner count, editable in place.',
          ko: '아이템 목록과 아이템 페이지 추가: 획득처, 사용처, 플래너 보유 수량을 바로 수정',
          ja: 'アイテム一覧とアイテムページ: 各アイテムの入手先、用途、プランナーの所持数をその場で編集。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Infinity Archive seasons and Game Packs, under Ascent with Basic and Core Archive.',
          ko: '어센트에 무한 아카이브 시즌과 게임 팩 추가, 기본·코어 아카이브와 함께 표시',
          ja: 'インフィニティ・アーカイブのシーズンとゲームパックを、ベーシック・アーカイブ、コア・アーカイブと並べてアセントに追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Voice lines tab on each character, with playback.',
          ko: '캐릭터별 보이스 탭 추가, 재생 지원',
          ja: 'キャラクターごとのボイスタブ（再生対応）。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each skill shows its use time and delay.',
          ko: '스킬별 사용 시간과 딜레이 표시',
          ja: 'スキルごとに使用時間とディレイを表示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Filter characters by artist; the artist on a character page links to it.',
          ko: '일러스트레이터별 캐릭터 필터 추가, 캐릭터 페이지의 일러스트레이터에서 바로 이동',
          ja: 'イラストレーターでキャラクターを絞り込み。キャラクターページのイラストからリンク。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Game text in all seven of the game’s languages, chosen separately from the site language.',
          ko: '게임 텍스트를 게임의 7개 언어로 표시, 사이트 언어와 별도로 선택',
          ja: 'ゲームテキストをゲームの7言語すべてで表示。サイトの言語とは別に選択。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage and story cards share one art size.',
          ko: '스테이지·스토리 카드 아트 크기 통일',
          ja: 'ステージとストーリーのカードのアートサイズを統一。',
        },
      },
    ],
  },
  {
    date: '2026-10-08',
    title: { en: 'Isabel, Aura Infusion and 1.9.7', ko: '이자벨, 성력 주입과 1.9.7', ja: 'イザベル、晟力注入と1.9.7' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0040',
        text: { en: 'Isabel added.', ko: '이자벨 추가', ja: 'イザベルを追加。' },
      },
      {
        kind: 'scene',
        code: 'CH0040',
        text: {
          en: 'Isabel’s Affection and Desire scenes and voice added.',
          ko: '이자벨의 어펙션·데자이어 장면과 보이스 추가',
          ja: 'イザベルのアフェクション・デザイアのシーンとボイスを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Aura Infusion: every character’s Surface and Deep paths, with their bonuses and costs, in the stat calculator and the Planner.',
          ko: '성력 주입: 캐릭터별 표층·심부 경로의 보너스와 비용을 스탯 계산기와 플래너에 추가',
          ja: '晟力注入: 全キャラクターの表層経路・深部経路のボーナスとコストを、ステータス計算機とプランナーに追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Parcel Raid supply run added; it drops the Aura Infusion material.',
          ko: '성력 주입 재료를 주는 특별 조달 택배 털이 추가',
          ja: '晟力注入の素材がドロップする特別調達「宅配荒らし」を追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Bloody Mary Go Round event stages and new Umbra Dei and Marisquerade seasons added.',
          ko: 'Bloody Mary Go Round 이벤트 스테이지와 새로운 움브라 데이·마리스커레이드 시즌 추가',
          ja: 'Bloody Mary Go Roundのイベントステージと、ウンブラ・デイ、マリスカレードの新シーズンを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.9.7.',
          ko: '게임 버전 1.9.7 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.9.7のコンテンツに対応しました。',
        },
      },
    ],
  },
  {
    date: '2026-09-22',
    title: { en: 'Rana and 1.8.3', ko: '라나와 1.8.3', ja: 'ラナと1.8.3' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0052',
        text: { en: 'Rana added.', ko: '라나 추가', ja: 'ラナを追加。' },
      },
      {
        kind: 'scene',
        code: 'CH0052',
        text: {
          en: 'Rana’s Affection and Desire scenes and voice added.',
          ko: '라나의 어펙션·데자이어 장면과 보이스 추가',
          ja: 'ラナのアフェクション・デザイアのシーンとボイスを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'PLEASE SAVE ME! event stages and new Marisquerade stages added.',
          ko: 'PLEASE SAVE ME! 이벤트 스테이지와 새로운 마리스커레이드 스테이지 추가',
          ja: 'PLEASE SAVE ME!のイベントステージとマリスカレードの新ステージを追加。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.8.3.',
          ko: '게임 버전 1.8.3 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.8.3のコンテンツに対応しました。',
        },
      },
    ],
  },
  {
    date: '2026-09-10',
    title: { en: 'Drama scenes and 1.7.3', ko: '드라마 장면과 1.7.3', ja: 'ドラマのシーンと1.7.3' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0058',
        text: { en: 'Bianca added.', ko: '비앙카 추가', ja: 'ビアンカを追加。' },
      },
      {
        kind: 'scene',
        code: 'CH0058',
        text: {
          en: 'Bianca’s skins, scenes and voice stay locked for 14 days, as the existing policy has it.',
          ko: '비앙카의 스킨·장면·보이스는 기존 정책대로 14일간 잠금',
          ja: 'ビアンカのスキン・シーン・ボイスは、既存の方針どおり14日間ロック。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: 'Static Drama scenes can now be opened in the viewer.',
          ko: '정적 드라마 장면을 이제 뷰어에서 열 수 있습니다.',
          ja: '静止画のドラマシーンをビューアで開けるようになりました。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.7.3.',
          ko: '게임 버전 1.7.3 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.7.3のコンテンツに対応しました。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The updater now reads the current live configuration correctly.',
          ko: '업데이터가 현재 라이브 설정을 올바르게 읽도록 수정했습니다.',
          ja: 'アップデーターが現在のライブ設定を正しく読み込むよう修正しました。',
        },
      },
    ],
  },
  {
    date: '2026-08-27',
    title: { en: 'Estelle, and English', ko: '에스텔, 그리고 영어', ja: 'エステル、そして英語' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0033',
        text: { en: 'Estelle added.', ko: '에스텔 추가', ja: 'エステルを追加。' },
      },
      {
        kind: 'scene',
        code: 'CH0033',
        text: {
          en: 'Estelle’s skins, scenes and voice stay locked for 14 days, as the existing policy has it.',
          ko: '에스텔의 스킨·장면·보이스는 기존 정책대로 14일간 잠금',
          ja: 'エステルのスキン・シーン・ボイスは、既存の方針どおり14日間ロック。',
        },
      },
      {
        kind: 'scene',
        code: 'CH0043',
        text: {
          en: 'Lafine’s scenes unlocked.',
          ko: '라피네 장면 잠금 해제',
          ja: 'ラフィネのシーンをロック解除。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The game’s own English text everywhere, not just names.',
          ko: '이름 외 게임 자체 영어 텍스트 전체 적용',
          ja: '名前だけでなく、ゲーム本来の英語テキストを全体に適用。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill levels, equipment slots and lobby subtitles in both languages.',
          ko: '스킬 레벨별 설명·장비 슬롯·로비 자막 양쪽 언어 지원',
          ja: 'スキルレベル、装備スロット、ロビーの字幕を両言語に対応。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage search matches English names.',
          ko: '스테이지 검색 영어 이름 지원',
          ja: 'ステージ検索が英語名に対応。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A complete button on every plan row.',
          ko: '계획 항목별 완료 버튼 추가',
          ja: '計画の各行に完了ボタン。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'MADness in a Dream event stages.',
          ko: 'MADness in a Dream 이벤트 스테이지 추가',
          ja: 'MADness in a Dreamのイベントステージ。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Nemesis season 3, Umbra Dei.',
          ko: '네메시스 3시즌 움브라 데이 추가',
          ja: 'ネメシスのシーズン3、ウンブラ・デイ。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event history art on the stage list.',
          ko: '스테이지 목록 이벤트 기록 아트 추가',
          ja: 'ステージ一覧にイベント履歴のアート。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Unclosed colour tags and line breaks showed as raw markup.',
          ko: '닫히지 않은 색상 태그·줄바꿈 태그가 원문 그대로 표시되던 문제를 수정했습니다.',
          ja: '閉じられていない色タグと改行タグがそのまま表示されていた問題を修正しました。',
        },
      },
    ],
  },
  {
    date: '2026-08-17',
    title: { en: 'The Planner', ko: '플래너', ja: 'プランナー' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Farm is now the Planner. Level, skills, equipment and star are one plan per unit, and star-up memories are farmed off the hard stages alongside every other material.',
          ko: '파밍이 플래너로 바뀌었습니다. 레벨·스킬·장비·성급을 유닛별 한 계획으로 관리하고, 승급에 필요한 메모리도 하드 스테이지에서 다른 재료와 함께 계산합니다.',
          ja: '周回はプランナーになりました。レベル・スキル・装備・★をユニットごとに1つの計画で管理し、★アップに必要なメモリーもほかの素材と一緒にハードステージから周回計算します。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Star-up planning: memories per star, what the memory shop charges as its price climbs, and how many days the hard stages take.',
          ko: '승급 계획 기능: 성급별 필요 메모리, 구매할수록 오르는 메모리 상점 가격, 하드 스테이지 파밍 예상 일수를 보여줍니다.',
          ja: '★アップの計画: ★ごとに必要なメモリー、購入するほど上がるメモリーショップの価格、ハードステージで何日かかるか。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each unit opens a plan popup with a current and target column. Nothing is saved until you press Save.',
          ko: '유닛을 누르면 현재/목표 계획 팝업이 열립니다. 저장을 눌러야 반영됩니다.',
          ja: 'ユニットを開くと現在と目標の列がある計画ポップアップが開きます。保存を押すまで保存されません。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Priority, hide, complete and remove sit on the unit row, so the popup is only needed to edit.',
          ko: '우선순위·숨김·완료·삭제를 유닛 행에서 바로 사용할 수 있습니다.',
          ja: '優先・非表示・完了・削除はユニットの行にあり、ポップアップは編集のときだけ必要です。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Inventory moved into a popup covering every material, both experience balances and every unit memory.',
          ko: '인벤토리가 팝업으로 바뀌었고, 모든 재료·경험치·메모리를 한곳에서 입력합니다.',
          ja: 'インベントリはポップアップになり、すべての素材、2種類の経験値、各ユニットのメモリーを入力できます。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'How many of a unit’s memories you hold can be typed straight into her plan, next to what she still needs.',
          ko: '해당 유닛의 보유 메모리 수를 계획 팝업에서 바로 입력할 수 있습니다. 부족한 수량 옆에 표시됩니다.',
          ja: 'ユニットのメモリーの所持数を、まだ必要な数の横で計画に直接入力できます。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The unit list shows what a plan consumes without opening it: a total needed-over-held panel above the list, and a per-unit breakdown on each row. Both collapse.',
          ko: '유닛 목록에서 계획을 열지 않아도 소비량을 볼 수 있습니다. 목록 위의 총 필요/보유 패널과 유닛별 내역이 각각 접힙니다.',
          ja: 'ユニット一覧で計画を開かずに消費量を確認: 一覧上部の合計必要数/所持数パネルと、各行のユニットごとの内訳。どちらも折りたためます。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The Clears tab is one collapsed accordion per zone, each showing its own recorded count.',
          ko: '클리어 탭이 존별 아코디언으로 바뀌고, 각 존의 기록 수를 표시합니다.',
          ja: 'クリアタブはゾーンごとに折りたたまれたアコーディオンになり、それぞれの記録数を表示します。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A four-step tour opens the first time you use the Planner, and this changelog opens once per update.',
          ko: '플래너를 처음 사용할 때 4단계 가이드가 표시되며, 업데이트마다 이 변경사항이 한 번 표시됩니다.',
          ja: 'プランナーを初めて使うときに4ステップのガイドが開き、この更新履歴はアップデートごとに1回表示されます。',
        },
      },
      {
        kind: 'fix',
        code: 'CH0043',
        text: {
          en: 'Lafine’s missing art now shows: her memory, cut-in, ultimate icon and scene thumbnails.',
          ko: '표시되지 않던 라피네의 아트를 추가했습니다. 메모리·컷인·궁극기 아이콘·시나리오 썸네일.',
          ja: '表示されていなかったラフィネのアートを表示: メモリー、カットイン、必殺技アイコン、シーンのサムネイル。',
        },
      },
      {
        kind: 'fix',
        code: 'CH0043',
        text: {
          en: 'Lafine’s date venues were missing from her profile.',
          ko: '라피네의 데이트 장소가 프로필에 표시되지 않던 문제를 수정했습니다.',
          ja: 'ラフィネのデート場所がプロフィールに表示されていなかった問題を修正。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Cash Crush Rush was missing its logo, currency and ticket art, and the raid stage had no art at all.',
          ko: '캐시 크러시 러시의 로고·재화·티켓 아트와 레이드 스테이지 아트가 누락되어 있던 문제를 수정했습니다.',
          ja: 'キャッシュクラッシュラッシュのロゴ・通貨・チケットのアートが欠けており、レイドステージにアートがなかった問題を修正。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Item slots with no grade — every character memory among them — were drawn without their ribbon.',
          ko: '등급이 없는 아이템 슬롯에 리본이 표시되지 않던 문제를 수정했습니다. 캐릭터 메모리가 모두 여기 해당합니다.',
          ja: '等級のないアイテムスロット（キャラクターのメモリーはすべてこれ）にリボンが表示されていなかった問題を修正。',
        },
      },
    ],
  },
  {
    date: '2026-08-13',
    title: { en: 'Lafine, sharing and recording', ko: '라피네, 공유와 녹화', ja: 'ラフィネ、共有と録画' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0043',
        text: { en: 'Lafine added.', ko: '라피네 추가', ja: 'ラフィネを追加。' },
      },
      {
        kind: 'scene',
        code: 'CH0043',
        text: {
          en: 'Lafine’s scenes stay locked for 14 days, as the existing policy has it.',
          ko: '라피네의 장면은 기존 정책대로 14일간 잠금',
          ja: 'ラフィネのシーンは、既存の方針どおり14日間ロック。',
        },
      },
      {
        kind: 'scene',
        code: 'CH0068',
        text: {
          en: 'Claire (Swimsuit) scenes unlocked.',
          ko: '클레어(수영복) 장면 잠금 해제',
          ja: 'クレア（水着）のシーンをロック解除。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Share links for units and scenes.',
          ko: '유닛 및 장면 공유 링크 기능 추가',
          ja: 'ユニットとシーンの共有リンク。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Video recording in the scene viewer.',
          ko: '장면 뷰어 영상 녹화 기능 추가',
          ja: 'シーンビューアで動画録画。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Units you own can be marked as collected.',
          ko: '보유한 유닛을 획득 표시할 수 있는 기능 추가',
          ja: '所持しているユニットを所持済みとしてマークできるように。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Collected units feed the farm page, so their materials count towards what you still need.',
          ko: '보유 유닛 정보를 파밍 페이지와 연동하여 필요한 재료 계산에 반영',
          ja: '所持ユニットを周回ページに連動し、その素材を必要数の計算に反映。',
        },
      },
    ],
  },
];

export const LATEST = RELEASES[0];

/** What the popup marks as seen, so a new release shows exactly once. */
export const latestKey = (): string => `changelog:${LATEST.date}`;
