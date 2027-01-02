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
  unit: { en: 'New unit', ko: '신규 파트너', ja: '新パートナー', zh: '新伙伴' },
  scene: { en: 'Scene', ko: '시나리오', ja: 'シナリオ', zh: '剧情' },
  feature: { en: 'Feature', ko: '기능', ja: '機能', zh: '功能' },
  fix: { en: 'Fix', ko: '수정', ja: '修正', zh: '修复' },
};

export const KIND_ORDER: ChangeKind[] = ['unit', 'scene', 'feature', 'fix'];

export const RELEASES: Release[] = [
  {
    date: '2027-01-02',
    title: { en: 'Battle simulator', ko: '전투 시뮬레이터', ja: 'バトルシミュレーター', zh: '战斗模拟器' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Battle simulator for Conquest and Archive (Basic, Core and Infinity Archive): simulate your team, find teams that clear a stage, and compare Game Packs. PvE only; no PvP simulator will be released.',
          ko: '작전과 아카이브(베이직, 코어, 인피니티 아카이브) 전투 시뮬레이터 추가: 내 팀 시뮬레이션, 스테이지를 클리어할 팀 찾기, 게임 팩 비교. PvE 전용이며 PvP 시뮬레이터는 공개하지 않습니다.',
          ja: '制覇とアーカイブ（ベーシック、コア、インフィニティ・アーカイブ）のバトルシミュレーターを追加。自分のチームのシミュレーション、ステージをクリアできるチームの検索、ゲームパックの比較。PvE専用で、PvPのシミュレーターは公開しません。',
          zh: '新增制霸与档案（基础、核心、无限档案）战斗模拟器：模拟我的队伍、寻找能通关的队伍、比较游戏卡包。仅限PvE，不会公开PvP模拟器。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Timed bursts in the battle simulator: Isabel waits until 3 enemies have Yearning, Casey until 2 have Target Acquired, Lumina until an ally is at 40% HP or less, and on multi-wave stages Victoria bursts during Sweetly! so Heavenly Taste stays. Everyone else bursts on auto.',
          ko: '전투 시뮬레이터에 타이밍 버스트 추가: 이자벨은 적 3명에게 갈망이 걸릴 때, 케이시는 적 2명에게 타겟 포착이 걸릴 때, 루미나는 아군 체력이 40% 이하일 때 버스트하고, 여러 웨이브 스테이지에서 빅토리아는 천상의 맛이 유지되도록 감미롭게! 도중에 버스트합니다. 나머지는 자동 버스트입니다.',
          ja: 'バトルシミュレーターにタイミングバーストを追加。イザベルやヴィクトリアなど、バーストのタイミングで結果が変わる一部のキャラクターは、その瞬間までバーストを待ちます。それ以外はオートのままです。',
          zh: '战斗模拟器新增择时爆发：伊莎贝尔、维多利亚等少数讲究爆发时机的角色会等到合适时刻再爆发，其余角色仍自动爆发。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle simulator: multi-wave results show how often each wave is cleared next to how often it is cleared with everyone alive, and Find the best team on stages with a hard "all partners survive" star runs several more searches, most led by how far teams get with everyone alive, then tries each opening crowd-control partner in turn if nothing reaches 5% three stars. Results are far more consistent from one search to the next.',
          ko: '전투 시뮬레이터: 여러 웨이브 결과에 웨이브별 전원 생존 클리어율과 함께 클리어율을 표시합니다. "전원 생존" 별이 어려운 스테이지에서는 최적 팀 찾기가 검색을 여러 번 더 하고(대부분 전원 생존으로 얼마나 버티는지 기준), 별 3개 5%에 못 미치면 초반 제어 캐릭터를 하나씩 넣어 봅니다. 검색할 때마다 결과가 훨씬 일정합니다.',
          ja: 'バトルシミュレーター: 複数ウェーブの結果に、全員生存での突破率と並べてウェーブごとの突破率を表示。「全員生存」の星が難しいステージでは、最適なチームの検索を複数回追加で行い（主に全員生存でどこまで進めるかが基準）、星3が5%に届かなければ序盤の行動阻害キャラを1人ずつ入れて試します。検索ごとの結果がずっと安定します。',
          zh: '战斗模拟器：多波次结果在全员存活通过率旁显示各波次的通过率；在"全员存活"星难以达成的关卡，寻找最佳队伍会再多搜索几次（多数按全员存活能坚持多远），若三星仍不到5%，再逐一放入开场控制角色尝试。每次搜索的结果更加稳定。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle simulator: event story stages, with each event’s bonus units. Prefer bonus units ranks teams by clear rate times the currency drop bonus, so new players can farm with the bonus partners they can still clear with.',
          ko: '전투 시뮬레이터: 이벤트 스토리 스테이지와 이벤트별 보너스 대상을 추가했습니다. 보너스 대상 우선을 켜면 클리어율 × 재화 드롭 보너스로 팀을 정렬해, 막 시작한 플레이어도 클리어할 수 있는 보너스 파트너로 파밍할 수 있습니다.',
          ja: 'バトルシミュレーター: イベントストーリーのステージと各イベントのボーナス対象を追加。「ボーナス対象を優先」でクリア率 × 通貨ドロップボーナスの順にチームを並べ、始めたばかりでもクリアできるボーナス対象で周回できます。',
          zh: '战斗模拟器：新增活动剧情关卡及各活动的加成单位。开启"优先加成单位"后，按通关率×货币掉落加成排序队伍，新玩家也能用还能通关的加成伙伴刷活动。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Item slots show the tier number only on equipment and vouchers, as the game does, so T6 pieces read 6 instead of 5; the art sits inside the slot as in game.',
          ko: '아이템 슬롯의 티어 숫자를 게임처럼 장비와 바우처에만 표시합니다. T6 장비가 5가 아닌 6으로 보이며, 아이콘이 게임처럼 슬롯 안쪽에 들어갑니다.',
          ja: 'アイテム枠のティア数字をゲームと同じく装備とバウチャーだけに表示。T6が5ではなく6と表示され、絵柄もゲーム同様に枠の内側に収まります。',
          zh: '物品格的阶级数字与游戏一致，只显示在装备和兑换券上，T6会显示为6而不是5；图标也像游戏中一样位于格子内侧。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Unreleased units get a plain card frame in the character list, and best-team results in the battle simulator no longer repeat the star lines.',
          ko: '캐릭터 목록에서 미출시 캐릭터 카드에 기본 테두리를 적용하고, 전투 시뮬레이터 최적 팀 결과에서 별 조건 줄이 두 번 나오지 않게 했습니다.',
          ja: 'キャラクター一覧で未実装キャラのカードに標準の枠を付け、バトルシミュレーターの最適チーム結果で星の条件が二重に表示されないように。',
          zh: '角色列表中未实装角色的卡片改用普通边框；战斗模拟器的最佳队伍结果不再重复显示星级条件。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Desire scenes where a spot reacts differently once a condition is met now follow it, so Mane (Swimsuit) hands over the beer after three bottles.',
          ko: '조건을 채우면 반응이 바뀌는 데자이어 장면이 제대로 진행됩니다. 마네(수영복)가 병 세 개 뒤 맥주를 건넵니다.',
          ja: '条件を満たすと反応が変わるデザイアのシーンが正しく進むように。マーネ(水着)が瓶3本の後にビールを渡します。',
          zh: '满足条件后反应会改变的欲望场景现在能正确推进，马内（泳装）在三瓶之后会递出啤酒。',
        },
      },
    ],
  },
  {
    date: '2026-12-30',
    title: { en: 'Mu and New Year, New Wings', ko: '뮤와 New Year, New Wings', ja: 'ミューとNew Year, New Wings', zh: '缪与新年新翼' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0008',
        text: {
          en: 'Mu added, with her Affection and Desire scenes.',
          ko: '뮤 추가, 어펙션·데자이어 장면 포함',
          ja: 'ミューを追加。アフェクション・デザイアのシーンを含む。',
          zh: '新增缪，包含好感与欲望场景。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.15.5 data, including the New Year, New Wings event and its story.',
          ko: '1.15.5 데이터 반영, New Year, New Wings 이벤트와 스토리 포함',
          ja: '1.15.5のデータ。New Year, New Wingsイベントとそのストーリーを含む。',
          zh: '1.15.5数据，包含新年新翼活动及其剧情。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Tier 6 earrings, necklaces, bracelets and rings with their stats and materials.',
          ko: '6티어 귀걸이·목걸이·팔찌·반지의 스탯과 재료 추가',
          ja: 'ティア6の耳飾り・首飾り・腕輪・指輪のステータスと素材を追加。',
          zh: '新增6阶耳环、项链、手链和戒指的属性与材料。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Lobby lines for New Year, Valentine\'s, summer, Halloween, Christmas and each character\'s birthday play in the skin viewer on the game\'s own dates.',
          ko: '새해·발렌타인·여름·할로윈·크리스마스·캐릭터 생일 로비 대사가 스킨 뷰어에서 게임과 같은 날짜에 재생',
          ja: 'お正月・バレンタイン・夏・ハロウィン・クリスマス・キャラの誕生日のロビーボイスを、スキンビューアーでゲームと同じ日付に再生。',
          zh: '皮肤查看器会在与游戏相同的日期播放新年、情人节、夏日、万圣节、圣诞节及角色生日的大厅语音。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Page links moved to a sidebar on the left on tablets and computers; phones keep the menu.',
          ko: '태블릿과 PC에서 페이지 링크를 왼쪽 사이드바로 이동, 휴대폰은 기존 메뉴 유지',
          ja: 'タブレットとPCではページのリンクを左のサイドバーに移動。スマホは従来のメニューのまま。',
          zh: '平板和电脑上的页面链接移至左侧边栏，手机仍使用菜单。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Team positions follow 1.15: with two units in the back row, the defender\'s two starting spots are swapped.',
          ko: '팀 위치에 1.15 변경 반영: 후열이 2명일 때 방어 측의 두 시작 위치가 서로 바뀜',
          ja: 'チーム位置を1.15に対応：後列が2人のとき、防衛側の2つの開始位置が入れ替わりました。',
          zh: '队伍站位已按1.15更新：后排为两人时，防守方的两个起始位置互换。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Planner: a count typed in the inventory is saved when you click outside the popup, and the unit plan asks before dropping a number you just typed.',
          ko: '플래너: 인벤토리에 입력한 수량이 창 밖을 눌러도 저장되고, 유닛 계획은 방금 입력한 숫자를 버리기 전에 확인',
          ja: 'プランナー：在庫に入力した数がウィンドウの外をクリックしても保存され、ユニット計画は入力したばかりの数値を破棄する前に確認します。',
          zh: '规划器：在库存中输入的数量在点击窗口外时也会保存，角色计划在放弃刚输入的数字前会先询问。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Boss intro titles of Marisquerade (every language) and Umbra Dei (Japanese, Chinese) are no longer black.',
          ko: '보스 등장 연출의 검게 나오던 제목 수정: 마리스커레이드(모든 언어), 움브라 데이(일본어·중국어)',
          ja: 'ボス登場演出の黒くなっていたタイトルを修正：マリスカレード（全言語）、ウンブラ・デイ（日本語・中国語）。',
          zh: '修复首领登场演出中标题显示为黑色的问题：玛丽假面舞会（所有语言）与翁布拉·戴（日语、中文）。',
        },
      },
    ],
  },
  {
    date: '2026-12-24',
    title: { en: 'Story player: missing lines', ko: '스토리 플레이어: 누락된 대사', ja: 'ストーリープレイヤー：抜けていたセリフ', zh: '剧情播放器：缺失的台词' },
    entries: [
      {
        kind: 'fix',
        text: {
          en: 'Stories play every line and movement: more than 500 lines, often the first one of a scene, were skipped.',
          ko: '스토리의 모든 대사와 연출을 재생: 장면 첫 대사 등 500개 이상의 대사가 건너뛰어지던 문제 수정',
          ja: 'ストーリーの全セリフと演出を再生：シーン冒頭など500以上のセリフが飛ばされていた問題を修正。',
          zh: '剧情现可播放全部台词与演出：此前有500多句台词（常为场景首句）被跳过。',
        },
      },
    ],
  },
  {
    date: '2026-12-23',
    title: { en: 'Ootakehime: skills and boss intro', ko: '대악희: 스킬과 등장 연출', ja: '大嶽姫：スキルと登場演出', zh: '大恶姬：技能与登场演出' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The skin, gacha and chibi viewers can copy the image to the clipboard.',
          ko: '스킨·가챠·SD 뷰어에서 이미지를 클립보드로 복사 가능',
          ja: 'スキン・ガチャ・SDビューアーで画像をクリップボードにコピー可能に。',
          zh: '皮肤、抽卡和Q版查看器可将图片复制到剪贴板。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The highlight around selected search boxes, buttons and tabs is no longer cut off.',
          ko: '선택한 검색창, 버튼, 탭의 강조 테두리가 잘리던 문제 수정',
          ja: '選択中の検索欄・ボタン・タブの強調枠が途切れる問題を修正。',
          zh: '修复选中的搜索框、按钮和标签页高亮边框被截断的问题。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skills of Ootakehime and her two gatekeepers added; their rotation conditions are named.',
          ko: '대악희와 두 문지기의 스킬 추가, 로테이션 조건 이름 표시',
          ja: '大嶽姫と門番2体のスキルを追加。ローテーション条件の名前を表示。',
          zh: '新增大恶姬与两名守门人的技能，并显示循环条件的名称。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Boss intro video of Ootakehime added to her Nemesis season; the older boss intros are now also in Japanese and Chinese.',
          ko: '네메시스 시즌에 대악희 등장 연출 영상 추가, 이전 보스 등장 연출도 일본어·중국어 지원',
          ja: 'ネメシスシーズンに大嶽姫の登場演出動画を追加。過去のボスの登場演出も日本語・中国語に対応。',
          zh: '涅墨西斯赛季新增大恶姬登场演出视频，旧首领的登场演出也支持日语和中文。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Chibis of Ootakehime, her two gatekeepers and the Godmother added.',
          ko: '대악희, 두 문지기, 갓마더의 SD 추가',
          ja: '大嶽姫、門番2体、ゴッドマザーのSDを追加。',
          zh: '新增大恶姬、两名守门人和教母的Q版模型。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: 'CODE: Velvet Royale: the epilogue can be read, and the event chibis and lobby pieces are added.',
          ko: 'CODE: Velvet Royale: 에필로그를 읽을 수 있고, 이벤트 SD와 로비 소품 추가',
          ja: 'CODE: Velvet Royale：エピローグを読めるようにし、イベントSDとロビーの小物を追加。',
          zh: '代号：皇家丝绒：可以阅读尾声，并新增活动Q版模型和大厅物件。',
        },
      },
    ],
  },
  {
    date: '2026-12-17',
    title: { en: 'Victoria (Model)', ko: '빅토리아(모델)', ja: 'ヴィクトリア(モデル)', zh: '维多利亚(模特)' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0072',
        text: {
          en: 'Victoria (Model) added, with her Affection and Desire scenes.',
          ko: '빅토리아(모델) 추가, 어펙션·데자이어 장면 포함',
          ja: 'ヴィクトリア(モデル)を追加。アフェクション・デザイアのシーンを含む。',
          zh: '新增维多利亚(模特)，包含好感与欲望场景。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.14.5 data, including the CODE: Velvet Royale event and its story.',
          ko: '1.14.5 데이터 반영, CODE: Velvet Royale 이벤트와 스토리 포함',
          ja: '1.14.5のデータ。CODE: Velvet Royaleイベントとそのストーリーを含む。',
          zh: '1.14.5数据，包含“代号：皇家丝绒”活动及其剧情。',
        },
      },
    ],
  },
  {
    date: '2026-12-16',
    title: { en: 'Uncensored art in stories', ko: '스토리 무수정 아트', ja: 'ストーリーの無修正アート', zh: '剧情无删减立绘' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The story player, Bond Stories and dates included, can switch between the ONE store (uncensored) and Google Play (censored) art while a scene plays. It starts on the uncensored art. Settings has the same choice, saved for stories and the skin viewer.',
          ko: '인연 스토리와 데이트를 포함한 스토리 플레이어에서 재생 중에 원스토어(무수정)와 구글 플레이(수정판) 아트를 바꿀 수 있습니다. 기본값은 무수정 아트입니다. 설정에서도 고를 수 있으며, 스토리와 스킨 뷰어에 함께 저장됩니다.',
          ja: '絆ストーリーやデートを含むストーリープレイヤーで、再生中にONE store(無修正)とGoogle Play(修正版)のアートを切り替えられます。初期設定は無修正です。設定からも選べ、ストーリーとスキンビューアの両方に保存されます。',
          zh: '剧情播放器（包括羁绊剧情和约会）可在播放时切换 ONE store（无删减）与 Google Play（删减版）立绘，默认使用无删减立绘。也可在设置中选择，剧情和皮肤查看器都会记住。',
        },
      },
    ],
  },
  {
    date: '2026-12-14',
    title: { en: 'Layers in every viewer', ko: '모든 뷰어에 레이어', ja: 'すべてのビューアにレイヤー', zh: '所有查看器支持图层' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The gacha, chibi and story viewers have the Layers panel too: hide or show any part of a figure, and hover it to see its name.',
          ko: '가챠, 치비, 스토리 뷰어에서도 레이어 패널을 쓸 수 있습니다. 그림의 각 부분을 숨기거나 표시하고, 마우스를 올리면 이름이 보입니다.',
          ja: 'ガチャ、ちび、ストーリーのビューアでもレイヤーパネルが使えます。パーツごとに表示・非表示を切り替えられ、カーソルを合わせると名前が表示されます。',
          zh: '抽卡、Q版和剧情查看器也加入了图层面板：可隐藏或显示角色的任意部分，悬停即可查看名称。',
        },
      },
    ],
  },
  {
    date: '2026-12-12',
    title: { en: 'Team positions', ko: '팀 위치', ja: 'チーム位置', zh: '队伍站位' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Team positions: set the front, middle and back units of both teams to see where everyone stops, who is furthest, and who skills that target the furthest enemy will hit.',
          ko: '팀 위치: 양 팀의 전열·중열·후열 유닛을 정하면 멈추는 위치, 가장 먼 유닛, 가장 먼 적을 노리는 스킬의 대상을 볼 수 있습니다.',
          ja: 'チーム位置: 両チームの前衛・中衛・後衛を選ぶと、停止位置、最も遠いユニット、最も遠い敵を狙うスキルの対象がわかります。',
          zh: '队伍站位：设置双方的前排、中排和后排单位，查看各单位停下的位置、谁最远，以及瞄准最远敌人的技能会命中谁。',
        },
      },
    ],
  },
  {
    date: '2026-12-11',
    title: { en: 'Bond Stories and dates', ko: '인연 스토리와 데이트', ja: '絆ストーリーとデート', zh: '羁绊剧情与约会' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Bond Stories play in the story player: open a character’s MochiTalk tab and press Play on a Bond Story. Its desire or affection scene opens in the viewer, then Continue plays the ending.',
          ko: '인연 스토리를 스토리 플레이어로 재생할 수 있습니다. 캐릭터의 모찌톡 탭에서 인연 스토리의 재생을 누르세요. 데자이어·어펙션 장면은 뷰어에서 열고, 계속을 누르면 마무리가 이어집니다.',
          ja: '絆ストーリーをストーリープレイヤーで再生できます。キャラクターのもちトークタブで絆ストーリーの「再生」を押してください。デザイア・アフェクションのシーンはビューアで開き、「続ける」で結末が流れます。',
          zh: '羁绊剧情可在剧情播放器中播放：在角色的MochiTalk标签中点击羁绊剧情的“播放”。欲望或好感场景在查看器中打开，点击“继续”播放结尾。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Dates play too: on a character’s page, pick up to three venues under Date venues, in order, and press Play date.',
          ko: '데이트도 재생됩니다. 캐릭터 페이지의 데이트 장소에서 최대 세 곳을 순서대로 고르고 데이트 재생을 누르세요.',
          ja: 'デートも再生できます。キャラクターページのデート場所で最大3か所を順に選び、「デートを再生」を押してください。',
          zh: '约会也可播放：在角色页面的约会地点中按顺序选择最多三个地点，然后点击“播放约会”。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Story player: characters no longer vanish and the screen no longer stays black when a scene fades out and straight back in.',
          ko: '스토리 플레이어: 장면이 페이드아웃 직후 다시 나타날 때 캐릭터가 사라지거나 화면이 검게 남던 문제를 고쳤습니다.',
          ja: 'ストーリープレイヤー: シーンがフェードアウト直後に戻るとき、キャラクターが消えたり画面が黒いままになる問題を修正しました。',
          zh: '剧情播放器：修复场景淡出后立即淡入时角色消失、画面保持黑屏的问题。',
        },
      },
    ],
  },
  {
    date: '2026-12-10',
    title: { en: 'Settings and art-first cards', ko: '설정과 그림 중심 카드', ja: '設定とイラスト中心のカード', zh: '设置与以立绘为主的卡片' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'One Settings panel (the gear in the top bar, or in the menu on phones) holds spoilers, language and game text, plus motion, high contrast, internal IDs and one volume for voice lines and music across the viewer, story, lobby and jukebox.',
          ko: '상단 바의 톱니바퀴(휴대폰은 메뉴 안)에 설정을 모았습니다: 스포일러, 언어, 게임 텍스트, 움직임, 고대비, 내부 ID, 그리고 뷰어·스토리·로비·주크박스에 함께 적용되는 보이스·음악 음량.',
          ja: '上部バーの歯車（スマホではメニュー内）に設定をまとめました。ネタバレ、言語、ゲームテキスト、モーション、ハイコントラスト、内部ID、そしてビューア・ストーリー・ロビー・ジュークボックス共通のボイスと音楽の音量。',
          zh: '设置集中到顶栏的齿轮（手机在菜单中）：剧透、语言、游戏文本、动态效果、高对比度、内部ID，以及查看器、剧情、大厅和点唱机共用的语音与音乐音量。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Character cards show the art first, framed by rarity (silver, gold, prism), with element, role, stars and faction in one row under the name. Position, Division, Artist and Faction filters sit behind More filters, and a character opened from the list has Previous and Next (also the ← → keys).',
          ko: '캐릭터 카드는 그림이 먼저 보이고 등급별 테두리(은·금·프리즘)를 두르며, 속성·역할·성급·소속은 이름 아래 한 줄에 모였습니다. 포지션·분대·일러스트·소속 필터는 필터 더보기로 옮겼고, 목록에서 연 캐릭터 페이지에는 이전·다음(← → 키도 가능)이 생겼습니다.',
          ja: 'キャラクターカードはイラストを大きく見せ、等級ごとの枠（銀・金・プリズム）で囲み、属性・ロール・★・所属を名前の下の1行にまとめました。ポジション・分隊・イラスト・所属のフィルターは「その他のフィルター」へ移り、一覧から開いたキャラクターページには「前へ」「次へ」（← →キーも可）が付きました。',
          zh: '角色卡片以立绘为主，按稀有度加边框（银、金、棱彩），属性、职责、星级和阵营集中在名称下方一行。站位、分队、画师和阵营筛选移至“更多筛选”，从列表打开的角色页面可用“上一个”“下一个”（也可按 ← →）。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Running events, banners and quest events show a bar of the time left. The story player can hide its UI (tap the scene to bring it back). The menu marks updates you have not read yet, under What’s new.',
          ko: '진행 중인 이벤트·픽업·퀘스트 이벤트에 남은 시간 막대가 표시됩니다. 스토리 플레이어에서 UI를 숨길 수 있습니다(장면을 누르면 다시 표시). 메뉴의 새로운 소식에 아직 안 본 업데이트 수가 표시됩니다.',
          ja: '開催中のイベント・ピックアップ・クエストイベントに残り時間のバーが付きました。ストーリープレイヤーでUIを非表示にできます（シーンをタップすると戻ります）。メニューの「新着情報」に未読の更新数が表示されます。',
          zh: '进行中的活动、卡池和任务活动显示剩余时间条。剧情播放器可隐藏UI（点击场景即可恢复）。菜单中的“更新内容”会标出尚未阅读的更新。',
        },
      },
      {
        kind: 'fix',
        code: 'CH0003',
        text: {
          en: 'DPS comparison: Yomi’s Thousand Miles now deals its damage, including the 3-hit follow-up every second use and the guaranteed crits under Curse Bind, and her burst’s single-target hit counts. Her DPS roughly triples.',
          ko: 'DPS 비교: 요미의 천리가 피해를 입히도록 수정(2회마다 3연타, 주박 중 확정 치명타 포함), 궁극기의 단일 대상 피해도 반영. DPS가 약 3배가 됩니다.',
          ja: 'DPS比較: ヨミの千里がダメージを与えるようになりました（2回ごとの3連撃、呪縛中の確定クリティカルを含む）。必殺技の単体ダメージも反映されます。DPSは約3倍になります。',
          zh: 'DPS对比：尤米的千里现在会造成伤害（包括每2次使用的3连击和咒缚期间的必定暴击），必杀技的单体伤害也会计入。她的DPS约提高到3倍。',
        },
      },
    ],
  },
  {
    date: '2026-12-09',
    title: { en: 'Tier maker', ko: '티어 메이커', ja: 'ティアメーカー', zh: '梯度表制作' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Tier maker under Tools: drag characters into your own tiers (or tap a character, then a tier), rename and recolour the tiers, keep several lists, and save one as an image or share it as a code. Names show under the pictures (switch them off with Show names), and Include NPCs adds 148 NPCs, including unreleased characters who already appear in the story, such as Mu. Tier names can be bold, italic, underlined or struck through.',
          ko: '도구에 티어 메이커 추가: 캐릭터를 나만의 티어로 끌어다 놓기(또는 캐릭터를 누른 뒤 티어 누르기), 티어 이름·색 변경, 여러 리스트 보관, 이미지로 저장하거나 코드로 공유. 그림 아래 이름 표시(이름 표시로 끄기), NPC 포함으로 NPC 148명 추가(뮤처럼 아직 출시 전이지만 스토리에 나오는 캐릭터 포함). 티어 이름에 굵게·기울임·밑줄·취소선 사용 가능',
          ja: 'ツールにティアメーカーを追加しました。キャラクターを自分のティアへドラッグ（またはキャラクター、ティアの順にタップ）し、ティアの名前や色を変え、複数のリストを保存して、画像で保存したりコードで共有したりできます。絵の下に名前が出ます（「名前を表示」でオフ）。「NPCを含む」でNPC 148人を追加できます（ミューのように未実装でもストーリーに登場するキャラクターを含む）。ティア名は太字・斜体・下線・取り消し線にできます。',
          zh: '工具中新增梯度表制作: 将角色拖入自己的梯度（或先点角色再点梯度），可修改梯度名称和颜色、保存多个列表，并保存为图片或以代码分享。图片下方显示名称（可用“显示名称”关闭），勾选“包含NPC”可加入148名NPC（包括缪这样尚未实装但已在剧情中登场的角色）。梯度名称可设为粗体、斜体、下划线或删除线。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'NPCs now show the face they talk with in the story, in the viewer, the story reader and the tier maker, instead of their battle chibi. Shade, Hermina, the Quartet Attendants and a Lesser Aberrant Spirit gained one.',
          ko: 'NPC가 뷰어·스토리 읽기·티어 메이커에서 전투 SD 대신 스토리 대화 아이콘으로 표시됩니다. 쉐이드, 에르미나, 사군자 수행원, 하급 원령 아이콘 추가',
          ja: 'NPCはビューア・ストーリー・ティアメーカーで、戦闘SDではなくストーリーの会話アイコンで表示されるようになりました。シェイド、エルミナ、四君子配下、下級怨霊のアイコンを追加しました。',
          zh: 'NPC在查看器、剧情阅读和梯度表制作中改为显示剧情对话头像，而不是战斗Q版。新增谢德、艾尔米娜、四君子修行者和低级异形灵的头像。',
        },
      },
    ],
  },
  {
    date: '2026-12-07',
    title: { en: 'Simplified Chinese', ko: '중국어 간체', ja: '簡体字中国語', zh: '简体中文' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The site is available in Simplified Chinese at /zh/: pick 简体中文 in the top bar. Names, skills and other game text use the game’s own Chinese.',
          ko: '사이트를 중국어 간체(/zh/)로 이용 가능: 상단 바에서 简体中文 선택. 이름, 스킬 등 게임 텍스트는 게임의 중국어 텍스트 사용',
          ja: 'サイトが簡体字中国語（/zh/）に対応しました。上部バーで「简体中文」を選んでください。名前やスキルなどのゲームテキストはゲーム本来の中国語を使います。',
          zh: '网站已支持简体中文（/zh/）: 在顶栏选择「简体中文」。名称、技能等游戏文本使用游戏自带的中文。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The site language and game text pickers are menus with a flag beside each language.',
          ko: '사이트 언어와 게임 텍스트 선택을 언어별 국기가 표시되는 메뉴로 변경',
          ja: 'サイトの言語とゲームテキストの選択を、言語ごとに国旗が付いたメニューに変更しました。',
          zh: '网站语言和游戏文本选择改为菜单，每种语言旁显示国旗。',
        },
      },
    ],
  },
  {
    date: '2026-12-05',
    title: { en: 'Japanese and a skill timeline', ko: '일본어와 스킬 타임라인', ja: '日本語とスキルタイムライン', zh: '日语与技能时间轴' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The site is available in Japanese: pick 日本語 in the top bar. Names, skills and other game text use the game\'s own Japanese.',
          ko: '사이트를 일본어로 이용 가능: 상단 바에서 日本語 선택. 이름, 스킬 등 게임 텍스트는 게임의 일본어 텍스트 사용',
          ja: 'サイトが日本語に対応しました。上部バーで「日本語」を選んでください。名前やスキルなどのゲームテキストはゲーム本来の日本語を使います。',
          zh: '网站已支持日语: 在顶栏选择「日本語」。名称、技能等游戏文本使用游戏自带的日语。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each language has its own address (/ko/, /ja/), so searches find pages in your language. The first visit opens in your browser\'s language, and the language you pick is remembered.',
          ko: '언어마다 별도 주소(/ko/, /ja/) 제공, 검색 결과에서 해당 언어 페이지 노출. 첫 방문 시 브라우저 언어로 열리고, 선택한 언어 기억',
          ja: '言語ごとに専用のアドレス(/ko/、/ja/)を用意し、検索でその言語のページが見つかるようになりました。初回はブラウザの言語で開き、選んだ言語は記憶されます。',
          zh: '每种语言都有自己的地址（/ko/、/ja/），搜索可以找到对应语言的页面。首次访问时按浏览器语言打开，并会记住你选择的语言。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill timeline: pick your team and see when each unit starts every skill, when it goes off, and when its projectiles land.',
          ko: '스킬 타임라인: 팀을 고르면 각 유닛의 스킬 시작, 효과 발동, 투사체 적중 시점 표시',
          ja: 'スキルタイムライン: チームを選ぶと、各ユニットのスキル開始、効果の発動、弾の着弾の時点を表示します。',
          zh: '技能时间轴: 选择队伍，查看每个单位何时开始施放各技能、效果何时生效、弹道何时命中。',
        },
      },
    ],
  },
  {
    date: '2026-12-03',
    title: { en: 'Gin (Model), 1.13.5 and a new home page', ko: '진(모델), 1.13.5와 새 홈 화면', ja: 'ジン(モデル)、1.13.5と新しいホーム', zh: '珍(模特)、1.13.5与新主页' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0071',
        text: {
          en: 'Gin (Model) added, with her Affection and Desire scenes.',
          ko: '진(모델) 추가, 어펙션·데자이어 장면 포함',
          ja: 'ジン(モデル)を追加。アフェクション・デザイアのシーンを含む。',
          zh: '新增珍(模特)，包含好感与欲望场景。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.13.5 data, including the Under, Cover, Wear event and its story.',
          ko: '1.13.5 데이터 반영, Under, Cover, Wear 이벤트와 스토리 포함',
          ja: '1.13.5のデータ。Under, Cover, Wearイベントとそのストーリーを含む。',
          zh: '1.13.5数据，包含Under, Cover, Wear活动及其剧情。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Under, Cover, Wear: the lobby chibis of Gin, Victoria, Kitty Bully and Laundry Bot Mk.1 under Event units.',
          ko: 'Under, Cover, Wear: 이벤트 유닛에 진, 빅토리아, 키티 불리, 세탁봇 mk.1 로비 SD 추가',
          ja: 'Under, Cover, Wear: イベントユニットにジン、ヴィクトリア、キティブリー、洗濯ロボMk.1のロビーSDを追加。',
          zh: 'Under, Cover, Wear: 活动单位中新增珍、维多利亚、小猫恶霸和洗涤机器人Mk.1的大厅Q版。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Quick search in the top bar (Ctrl+K or /) finds any character, item or page; a keyword query such as role:tank star>=3 lists the characters it matches.',
          ko: '상단 바 빠른 검색(Ctrl+K 또는 /)으로 캐릭터, 아이템, 페이지 검색. role:tank star>=3 같은 키워드로 해당 캐릭터 목록 표시',
          ja: '上部バーのクイック検索（Ctrl+K または /）でキャラクター、アイテム、ページを検索。role:tank star>=3 のようなキーワードで該当キャラクターを一覧表示。',
          zh: '顶栏快速搜索（Ctrl+K 或 /）可查找任意角色、道具或页面；输入 role:tank star>=3 等关键词可列出符合条件的角色。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Characters: the search box takes keywords (element, role, position, division, faction, rarity, artist, voice, skins, is:collected …) with and, or, - and brackets, and shows how it read them.',
          ko: '캐릭터: 검색창에서 키워드(속성, 역할, 포지션, 진영, 소속, 등급, 일러스트, 성우, 스킨, is:collected 등)와 and, or, -, 괄호 사용 가능, 해석된 조건 표시',
          ja: 'キャラクター: 検索欄でキーワード（属性、役割、ポジション、所属、ファクション、等級、イラスト、声優、スキン、is:collected など）と and、or、-、括弧が使え、解釈した条件を表示。',
          zh: '角色: 搜索框支持关键词（属性、职能、站位、所属、阵营、稀有度、画师、声优、皮肤、is:collected 等），可用 and、or、- 和括号组合，并显示解析结果。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Search by skill effect, in the list and in quick search: fx:heal, fx:shield, fx:poison, fx:cleanse, buff:atk, debuff:def, cc:stun, burst:shield.',
          ko: '스킬 효과로 검색 (목록과 빠른 검색): fx:heal, fx:shield, fx:poison, fx:cleanse, buff:atk, debuff:def, cc:stun, burst:shield',
          ja: 'スキル効果で検索（一覧とクイック検索）: fx:heal、fx:shield、fx:poison、fx:cleanse、buff:atk、debuff:def、cc:stun、burst:shield。',
          zh: '按技能效果搜索（列表与快速搜索）: fx:heal、fx:shield、fx:poison、fx:cleanse、buff:atk、debuff:def、cc:stun、burst:shield。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Home: a scene from the game at the top, quick links, and every section as a card with its own picture.',
          ko: '홈: 상단 게임 장면, 바로가기, 섹션별 이미지 카드',
          ja: 'ホーム: 上部にゲームのシーン、クイックリンク、各セクションを画像付きカードで表示。',
          zh: '主页: 顶部为游戏场景，附快捷链接，各板块以带图卡片展示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Navigation grouped into Database, Tools and Site, with a sidebar on wide screens that can collapse to icons.',
          ko: '메뉴를 데이터베이스·도구·사이트로 정리, 넓은 화면에서 아이콘으로 접을 수 있는 사이드바',
          ja: 'メニューをデータベース・ツール・サイトに整理。ワイド画面ではアイコンに折りたためるサイドバー。',
          zh: '导航分为数据库、工具和网站三组，宽屏下有可折叠为图标的侧边栏。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Hover a character or item link to see a small card with its icon and key facts.',
          ko: '캐릭터·아이템 링크에 마우스를 올리면 아이콘과 주요 정보 카드 표시',
          ja: 'キャラクターやアイテムのリンクにカーソルを合わせると、アイコンと主な情報のカードを表示。',
          zh: '将鼠标悬停在角色或道具链接上，可看到带图标和关键信息的小卡片。',
        },
      },
    ],
  },
  {
    date: '2026-11-30',
    title: { en: 'Chibi viewers', ko: 'SD 뷰어', ja: 'SDビューア', zh: 'Q版查看器' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Tied Together by Fate: Yomi\'s room on the event mission panel, with her pose for each point step behind the sliding doors.',
          ko: '묶고 묶이는 인연: 이벤트 미션 패널에 요미의 방 추가, 포인트 단계별 포즈와 미닫이문 전환',
          ja: '縛り縛られるキズナ: イベントミッションパネルにヨミの部屋を追加。ポイント段階ごとのポーズと襖の切り替え。',
          zh: '命运紧缚的羁绊: 活动任务面板新增尤米的房间，按积分阶段展示她在拉门后的姿势。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Viewer: new Chibi tab with every playable and NPC chibi, and an Event chibi tab with the event box draws, lobby chibis, event units and event pages.',
          ko: '뷰어: 플레이어블·NPC SD 전체를 보는 SD 탭, 이벤트 뽑기·로비 SD·이벤트 유닛·이벤트 페이지를 보는 이벤트 SD 탭 추가',
          ja: 'ビューア: プレイアブル・NPCのSDをすべて見られるSDタブと、イベントガチャ・ロビーSD・イベントユニット・イベントページのイベントSDタブを追加。',
          zh: '查看器: 新增Q版标签页，包含所有可玩角色和NPC的Q版；新增活动Q版标签页，包含活动抽奖箱、大厅Q版、活动单位和活动页面。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event chibi: minigame rigs for Summer WITH MAiD (Claire (Swimsuit) on her surfboard, plus the encounter units, maids and objects) and Nightmare Carnival (Dan Xi (Halloween) in the rhythm game, plus its NPCs).',
          ko: '이벤트 SD: Summer with MAiD 미니게임(서핑보드 위 클레어(수영복), 조우 유닛·메이드·오브젝트)과 Nightmare Carnival 리듬 게임(단희(할로윈), NPC) SD 추가',
          ja: 'イベントSD: MAiDと過ごす夏のミニゲーム（サーフボードに乗ったクレア（水着）、遭遇ユニット・メイド・オブジェクト）とNightmare Carnivalのリズムゲーム（タンキ（ハロウィン）、NPC）のリグを追加。',
          zh: '活动Q版: 新增Summer WITH MAiD小游戏的模型（冲浪板上的克莱尔（泳装）及遭遇单位、女仆和物件）和Nightmare Carnival节奏游戏的模型（丹茜（万圣节）及其NPC）。',
        },
      },
    ],
  },
  {
    date: '2026-11-29',
    title: { en: 'Nemesis boss intros', ko: '네메시스 보스 등장 연출', ja: 'ネメシスのボス登場演出', zh: '涅墨西斯首领登场演出' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The Umbra Dei and Marisquerade season pages play the boss entrance cutscene, with the title in the site language.',
          ko: '움브라 데이·마리스커레이드 시즌 페이지에서 보스 등장 연출 재생, 타이틀은 사이트 언어로 표시',
          ja: 'ウンブラ・デイとマリスカレードのシーズンページでボス登場演出を再生。タイトルはサイトの言語で表示。',
          zh: '翁布拉·戴和玛丽假面舞会的赛季页面会播放首领登场过场动画，标题以网站语言显示。',
        },
      },
    ],
  },
  {
    date: '2026-11-23',
    title: { en: 'Viewer export and summon cutscene controls', ko: '뷰어 내보내기와 호출 연출 조작', ja: 'ビューアの書き出しと呼出演出の操作', zh: '查看器导出与召唤演出控制' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The skin, summon and chibi viewers have separate Record and Save buttons. Videos can be WebM, animated WebP, APNG or GIF, captured live or as one loop. Images can be PNG or WebP, saved at full size or as the current view.',
          ko: '스킨·호출·치비 뷰어에 녹화와 저장 분리: 동영상은 WebM·애니메이션 WebP·APNG·GIF, 실시간 또는 한 루프로 녹화, 이미지는 PNG·WebP, 전체 또는 화면 범위로 저장',
          ja: 'スキン・呼出・SDビューアで録画と保存を分離。動画はWebM・アニメーションWebP・APNG・GIFで、リアルタイムまたは1ループで録画。画像はPNG・WebPで、全体または表示範囲で保存。',
          zh: '皮肤、召唤和Q版查看器的录制与保存按钮分开。视频可选WebM、动态WebP、APNG或GIF，可实时录制或录制一个循环。图片可选PNG或WebP，按完整尺寸或当前视图保存。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The summon cutscene viewer adds scene or clip mode, speed, pause, advance and image save.',
          ko: '호출 연출 뷰어에 장면·클립 모드, 속도, 일시정지, 진행, 이미지 저장 추가',
          ja: '呼出演出ビューアにシーン・クリップモード、速度、一時停止、進む、画像保存を追加。',
          zh: '召唤演出查看器新增场景/片段模式、速度、暂停、前进和图片保存。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Chibi recordings keep full quality.',
          ko: '치비 녹화 화질 저하 수정',
          ja: 'SDの録画画質の低下を修正。',
          zh: 'Q版录像保持完整画质。',
        },
      },
    ],
  },
  {
    date: '2026-11-19',
    title: { en: 'Yomi and 1.12.4', ko: '요미와 1.12.4', ja: 'ヨミと1.12.4', zh: '尤米与1.12.4' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0003',
        text: {
          en: 'Yomi added, with her Affection and Desire scenes.',
          ko: '요미 추가, 어펙션·데자이어 장면 포함',
          ja: 'ヨミを追加。アフェクション・デザイアのシーンを含む。',
          zh: '新增尤米，包含好感与欲望场景。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.12.4 data.',
          ko: '1.12.4 데이터 반영',
          ja: '1.12.4のデータ。',
          zh: '1.12.4数据。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The home page lists events in their exchange phase and quest events. The rewards page links each quest set.',
          ko: '홈에 교환 기간 이벤트와 퀘스트 이벤트 표시, 보상 페이지에 퀘스트 세트 링크',
          ja: 'ホームに交換期間中のイベントとクエストイベントを表示。報酬ページから各クエストセットにリンク。',
          zh: '主页列出处于兑换阶段的活动和任务活动。奖励页面链接到各任务组。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Scenes stop the voice when the script says to.',
          ko: '장면 스크립트의 보이스 정지 반영',
          ja: 'シーンのスクリプトに従ってボイスを停止。',
          zh: '场景会按脚本指示停止语音。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The formula and DPS pages cap the damage bonus against negative Defense the way the game does.',
          ko: '공식·DPS 페이지에서 음수 방어력 대상 피해 보너스를 게임과 같이 상한 적용',
          ja: '計算式・DPSページで、マイナス防御力の対象へのダメージボーナスにゲームと同じ上限を適用。',
          zh: '公式与DPS页面按游戏方式限制对负防御目标的伤害加成。',
        },
      },
    ],
  },
  {
    date: '2026-11-16',
    title: { en: 'Line order tab', ko: '배치 순서 탭', ja: '配置順タブ', zh: '站位顺序标签页' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The character list adds a Line order tab, linked from the line order popup on character pages.',
          ko: '캐릭터 목록에 배치 순서 탭 추가, 캐릭터 페이지의 배치 순서 팝업에서 연결',
          ja: 'キャラクター一覧に配置順タブを追加。キャラクターページの配置順ポップアップからリンク。',
          zh: '角色列表新增站位顺序标签页，可从角色页面的站位顺序弹窗跳转。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Planner units can be completed from held items even when other units have priority.',
          ko: '플래너에서 다른 유닛이 우선이어도 보유 재료로 유닛 완료 가능',
          ja: 'プランナーで他のユニットが優先でも、所持素材でユニットを完了可能に。',
          zh: '即使其他单位优先，规划器中的单位也可用持有道具完成。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Thousand Miles shows its repeat-hit bonus only on a unit the cast has already hit.',
          ko: 'Thousand Miles의 반복 타격 보너스를 이미 맞은 유닛에만 표시',
          ja: 'Thousand Milesの連続ヒットボーナスを、すでに命中したユニットにのみ表示。',
          zh: 'Thousand Miles仅在本次施放已命中的单位上显示连击加成。',
        },
      },
    ],
  },
  {
    date: '2026-11-13',
    title: { en: 'Clearer skill text', ko: '더 명확한 스킬 설명', ja: 'より明確なスキル説明', zh: '更清晰的技能说明' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Skill text names the caster on shared buffs and reads stack thresholds and wave-start passives. It lists the skills an attack trigger counts and gives unnamed trigger skills and marks readable names.',
          ko: '스킬 설명에 공유 버프의 시전자, 중첩 조건, 웨이브 시작 패시브, 공격 트리거가 세는 스킬 표시, 이름 없는 트리거 스킬·표식에 이름 부여',
          ja: 'スキル説明で共有バフの発動者、スタック条件、WAVE開始時のパッシブ、攻撃トリガーが数えるスキルを表示し、名前のないトリガースキルやマークに名前を付与。',
          zh: '技能说明会标明共享增益的施放者，解读层数门槛和波次开始时的被动；列出攻击触发计数的技能，并为无名触发技能和标记命名。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Spirit link explains that overflow damage passes to the linked ally.',
          ko: '영혼 결속이 초과 피해를 연결된 아군에게 넘기는 효과임을 설명',
          ja: '魂の結束が、超過ダメージを結ばれた味方に渡す効果であることを説明。',
          zh: '灵魂链接说明溢出伤害会转移给被链接的友方。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'On touch screens, member lists open on tap.',
          ko: '터치 화면에서 소속 목록이 탭으로 열리도록 수정',
          ja: 'タッチ画面で所属メンバーの一覧がタップで開くように修正。',
          zh: '在触屏设备上，成员列表点按即可打开。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Kouchou (Halloween)\'s first skill targets the enemy with the highest physical attack.',
          ko: '홍접(할로윈) 1스킬이 물리 공격력이 가장 높은 적을 대상으로 지정',
          ja: 'コウチョウ（ハロウィン）のスキル1が物理攻撃力の最も高い敵を対象にするように修正。',
          zh: '红蝶（万圣节）的技能1会以物理攻击力最高的敌人为目标。',
        },
      },
    ],
  },
  {
    date: '2026-11-09',
    title: { en: 'Story theatre mode', ko: '스토리 전체 화면', ja: 'ストーリーのシアターモード', zh: '剧情剧场模式' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The story player adds a theatre mode and renders at your screen\'s pixel density.',
          ko: '스토리 플레이어에 전체 화면 모드 추가, 화면 해상도에 맞춰 렌더링',
          ja: 'ストーリープレイヤーにシアターモードを追加し、画面のピクセル密度で描画。',
          zh: '剧情播放器新增剧场模式，并按屏幕像素密度渲染。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story fades, effects, shapes, tints and emotes now match the game.',
          ko: '스토리의 페이드, 효과, 도형, 색조, 이모트를 게임과 동일하게 표현',
          ja: 'ストーリーのフェード、エフェクト、図形、色調、エモートをゲームと同じ表現に。',
          zh: '剧情的淡入淡出、特效、图形、色调和表情现与游戏一致。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The DPS comparison counts a hit that skips repeat targets once per target.',
          ko: 'DPS 비교에서 중복 대상 제외 타격을 대상별 1회로 계산',
          ja: 'DPS比較で、同じ対象を除外するヒットを対象ごとに1回として計算。',
          zh: 'DPS对比中，跳过重复目标的命中按每个目标计算一次。',
        },
      },
    ],
  },
  {
    date: '2026-11-07',
    title: { en: 'Stacking rules and Halloween side stories', ko: '중첩 규칙과 할로윈 외전', ja: 'スタックのルールとハロウィンのサイドストーリー', zh: '叠加规则与万圣节支线剧情' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The DPS comparison stacks buffs and damage over time the way the game does. Skill details show each effect\'s stacking rule.',
          ko: 'DPS 비교에 게임과 같은 버프·지속 피해 중첩 적용, 스킬 상세에 효과별 중첩 규칙 표시',
          ja: 'DPS比較でバフと継続ダメージをゲームと同じようにスタック。スキル詳細に効果ごとのスタックルールを表示。',
          zh: 'DPS对比按游戏方式叠加增益和持续伤害。技能详情显示每个效果的叠加规则。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The Nightmare Carnival event page adds map chibis and lists each Halloween side story with its ghosts.',
          ko: 'Nightmare Carnival 이벤트 페이지에 맵 치비 추가, 할로윈 외전별 유령 표시',
          ja: 'Nightmare Carnivalのイベントページにマップのちびキャラを追加し、ハロウィンのサイドストーリーごとに幽霊を表示。',
          zh: 'Nightmare Carnival活动页面新增地图Q版，并列出每段万圣节支线剧情及其幽灵。',
        },
      },
    ],
  },
  {
    date: '2026-11-06',
    title: { en: 'Activity Log and readable skill details', ko: '활동 일지와 스킬 상세 개선', ja: '活動日誌とわかりやすいスキル詳細', zh: '活动日志与易读的技能详情' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'The story page adds the Activity Log side stories.',
          ko: '스토리 페이지에 활동 일지 외전 추가',
          ja: 'ストーリーページに活動日誌のサイドストーリーを追加。',
          zh: '剧情页面新增活动日志支线剧情。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill text resolves hidden markers and names every state. It shows fixed critical chances, ranges, hit counts, and whether a multi-hit value repeats per hit or is split across hits.',
          ko: '스킬 설명에서 숨은 표식 해석, 모든 상태 이름, 고정 치명 확률, 범위, 타격 수, 다단 타격 수치의 타격별 반복·분할 여부 표시',
          ja: 'スキル説明で隠しマークを解釈し、すべての状態に名前を表示。固定の会心率、範囲、ヒット数、多段ヒットの数値がヒットごとに繰り返すか分割されるかを表示。',
          zh: '技能说明会解析隐藏标记并为每个状态命名，显示固定暴击率、范围、命中次数，以及多段数值是每段重复还是分摊到各段。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The viewer\'s store switch and camera modes respond to clicks again.',
          ko: '뷰어의 스토어 전환과 카메라 모드 버튼 클릭 수정',
          ja: 'ビューアのストア切り替えとカメラモードがクリックに反応するよう修正。',
          zh: '查看器的商店切换和镜头模式重新响应点击。',
        },
      },
    ],
  },
  {
    date: '2026-11-05',
    title: { en: 'Dan Xi (Halloween) and Nightmare Carnival', ko: '단희(할로윈)와 Nightmare Carnival', ja: 'タンキ（ハロウィン）とNightmare Carnival', zh: '丹茜（万圣节）与Nightmare Carnival' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0069',
        text: {
          en: 'Dan Xi (Halloween) added, with her Affection and Desire scenes.',
          ko: '단희(할로윈) 추가, 어펙션·데자이어 장면 포함',
          ja: 'タンキ（ハロウィン）を追加。アフェクション・デザイアのシーンを含む。',
          zh: '新增丹茜（万圣节），包含好感与欲望场景。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.11.6 data: the Nightmare Carnival event, with the 11/5 patch\'s talisman touch fix and new reaction clips.',
          ko: '1.11.6 데이터: Nightmare Carnival 이벤트, 11/5 패치의 부적 터치 수정과 신규 반응 클립',
          ja: '1.11.6のデータ: Nightmare Carnivalイベント、11/5パッチの護符タッチ修正と新しいリアクションクリップ。',
          zh: '1.11.6数据: Nightmare Carnival活动，含11/5补丁的护符触摸修复和新的反应片段。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The rhythm minigame\'s event page shows its song art and titles.',
          ko: '리듬 미니게임 이벤트 페이지에 곡 아트와 제목 표시',
          ja: 'リズムミニゲームのイベントページに曲のアートとタイトルを表示。',
          zh: '节奏小游戏的活动页面显示曲目封面和标题。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Infinity Archive opens on the season that is running or next. Seasons list Basic and the live ones first, and each season has its own link.',
          ko: '인피니티 아카이브를 진행 중 또는 다음 시즌으로 표시, 기본·진행 중 시즌 우선 정렬, 시즌별 링크',
          ja: 'インフィニティ・アーカイブを開催中または次のシーズンで表示。ベーシックと開催中のシーズンを先に並べ、シーズンごとにリンク。',
          zh: '无限档案会打开正在进行或即将开始的赛季。赛季列表先列出基础档案和进行中的赛季，每个赛季都有独立链接。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'A Planner row shows its completion from unsaved edits.',
          ko: '플래너 행에 저장 전 수정 내용의 완료 상태 표시',
          ja: 'プランナーの行に、保存前の編集内容での完了状態を表示。',
          zh: '规划器的行会显示未保存编辑后的完成状态。',
        },
      },
    ],
  },
  {
    date: '2026-11-03',
    title: { en: 'Stat comparison and equipment use', ko: '스탯 비교와 장비 사용 현황', ja: 'ステータス比較と装備の使用状況', zh: '属性对比与装备使用' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Character list tabs, each with its own link: the list, Stat comparison and Equipment use, all sharing the same filters.',
          ko: '캐릭터 목록에 탭 추가, 탭별 링크 제공: 목록, 스탯 비교, 장비 사용 현황. 필터는 모든 탭에 공통 적용',
          ja: 'キャラクター一覧にタブを追加（タブごとにリンク）: 一覧、ステータス比較、装備の使用状況。フィルターはすべてのタブで共通。',
          zh: '角色列表标签页（各有独立链接）: 列表、属性对比和装备使用，共用同一组筛选条件。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stat comparison: set one level, star, equipment, affection and infusion for every unit, then sort any stat. Share a link to your exact setup, such as the lowest Defense among tanks.',
          ko: '스탯 비교: 모든 유닛에 같은 레벨·성급·장비·호감도·인퓨전을 적용하고 스탯별로 정렬. 탱커 중 방어력 최저처럼 현재 설정을 링크로 공유 가능',
          ja: 'ステータス比較: 全ユニットに同じレベル・★・装備・好感度・晟力注入を設定し、任意のステータスで並び替え。タンクの中で最も低い防御力など、現在の設定をリンクで共有可能。',
          zh: '属性对比: 为所有单位设定相同的等级、星级、装备、好感和晟气注入，再按任意属性排序。可分享当前设置的链接，例如坦克中防御力最低者。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Equipment use: which characters use each of the 12 equipment types, and the three types each character uses.',
          ko: '장비 사용 현황: 12종 장비별 사용 캐릭터와 캐릭터별 장비 3종 표시',
          ja: '装備の使用状況: 12種類の装備ごとに使うキャラクターと、キャラクターごとに使う装備3種類を表示。',
          zh: '装备使用: 12种装备分别由哪些角色使用，以及每个角色使用的三种装备。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Pages no longer jump on load for Korean and returning visitors.',
          ko: '한국어 사용자와 재방문자의 페이지 로딩 시 화면 밀림 수정',
          ja: '韓国語ユーザーと再訪問ユーザーで読み込み時に画面がずれる問題を修正。',
          zh: '韩语用户和回访用户的页面加载时不再跳动。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'A notice appears when the Google Drive sign-in expires.',
          ko: 'Google 드라이브 로그인 만료 시 알림 표시',
          ja: 'Googleドライブのログイン期限切れ時に通知を表示。',
          zh: 'Google云端硬盘登录过期时会显示提示。',
        },
      },
    ],
  },
  {
    date: '2026-11-02',
    title: { en: 'Google Drive sync and a rebuilt DPS comparison', ko: 'Google 드라이브 동기화와 DPS 비교 개편', ja: 'Googleドライブ同期とDPS比較の刷新', zh: 'Google云端硬盘同步与重做的DPS对比' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Sync your planner, collection and parties between devices through your own Google Drive.',
          ko: '플래너, 컬렉션, 파티를 내 Google 드라이브로 기기 간 동기화',
          ja: 'プランナー、コレクション、パーティを自分のGoogleドライブで端末間同期。',
          zh: '通过你自己的Google云端硬盘在设备间同步规划器、收藏和队伍。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison now simulates the fight cast by cast, with star, skill, burst and equipment tier and level, plus fight length.',
          ko: 'DPS 비교를 시전 단위 시뮬레이션으로 개편, 성급·스킬·버스트·장비 등급과 레벨, 전투 시간 선택 가능',
          ja: 'DPS比較を発動単位のシミュレーションに刷新。★、スキル、バースト、装備のティアとレベル、戦闘時間を選択可能。',
          zh: 'DPS对比现按每次施放模拟战斗，可设定星级、技能、爆发、装备阶级与等级以及战斗时长。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison counts passive triggers, follow-up skills, skill variants, stacking buffs, on-hit and on-crit procs, repeating effects and summons, listing passive and summon damage per unit.',
          ko: 'DPS 비교에 패시브 발동, 추가 스킬, 스킬 변형, 버프 중첩, 타격·치명 발동, 반복 효과, 소환수 반영, 유닛별 패시브·소환수 피해 표시',
          ja: 'DPS比較でパッシブ発動、追加スキル、スキルの変化、バフのスタック、命中時・会心時の発動、繰り返し効果、召喚を反映し、ユニットごとにパッシブと召喚のダメージを表示。',
          zh: 'DPS对比计入被动触发、追加技能、技能变体、叠加增益、命中与暴击时触发、重复效果和召唤物，并按单位列出被动和召唤伤害。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison rotation modes: full fight, opening then loop without burst, opening only, loop only or burst only.',
          ko: 'DPS 비교 사이클 선택: 전체, 버스트 없이 시작 후 루프, 시작만, 루프만, 버스트만',
          ja: 'DPS比較のローテーションモード: 全体、バーストなしで開始後ループ、開始のみ、ループのみ、バーストのみ。',
          zh: 'DPS对比轮转模式: 完整战斗、开场后不含爆发循环、仅开场、仅循环或仅爆发。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill details show flat buff amounts that were missing, such as Evasion and damage reduction.',
          ko: '스킬 상세에서 누락되었던 회피, 받는 피해 감소 등의 수치 표시',
          ja: 'スキル詳細で、欠けていた回避や被ダメージ軽減などの固定値バフを表示。',
          zh: '技能详情显示此前缺失的固定增益数值，如闪避和伤害减免。',
        },
      },
    ],
  },
  {
    date: '2026-11-01',
    title: { en: 'Story player', ko: '스토리 플레이어', ja: 'ストーリープレイヤー', zh: '剧情播放器' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Story scene player: play released main and event stories with backgrounds, characters, music, sound effects, motion, emotes, screen effects, choices and the game\'s text layout.',
          ko: '스토리 플레이어 추가: 공개된 메인·이벤트 스토리를 배경, 캐릭터, 음악, 효과음, 동작, 이모트, 화면 효과, 선택지, 게임 텍스트 배치로 재생',
          ja: 'ストーリーのシーンプレイヤー: 公開済みのメイン・イベントストーリーを背景、キャラクター、音楽、効果音、モーション、エモート、画面効果、選択肢、ゲームのテキスト配置で再生。',
          zh: '剧情场景播放器: 播放已上线的主线与活动剧情，包含背景、角色、音乐、音效、动作、表情、画面特效、选项和游戏的文本排版。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story battles play as their full sequence, with battle lines, in-battle scripts and battle music.',
          ko: '스토리 전투를 전체 진행 순서대로 재생, 전투 대사와 전투 중 스크립트, 전투 음악 포함',
          ja: 'ストーリーの戦闘を戦闘中のセリフ、戦闘内スクリプト、戦闘BGMを含めて全体の流れ通りに再生。',
          zh: '剧情战斗按完整流程播放，包含战斗台词、战斗内脚本和战斗音乐。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage enemies open in a popup, with their rotation skills clickable.',
          ko: '스테이지 적 정보를 팝업으로 표시, 스킬 순서의 스킬을 눌러 확인 가능',
          ja: 'ステージの敵をポップアップで表示し、ローテーションのスキルをクリックで確認可能に。',
          zh: '关卡敌人在弹窗中打开，其轮转技能可点击查看。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Planner routes can swap a stage for an equivalent one in the same chapter.',
          ko: '플래너 경로에서 같은 챕터의 동등한 스테이지로 교체 가능',
          ja: 'プランナーのルートで、同じ章の同等のステージに入れ替え可能に。',
          zh: '规划器路线可将关卡替换为同一章节中的同等关卡。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill text names trigger marks after the passive that reads them, and placeholder equipment tiers are gone.',
          ko: '스킬 설명의 발동 표식을 해당 패시브 이름으로 표시, 임시 장비 단계 제거',
          ja: 'スキル説明の発動マークを、それを読むパッシブの名前で表示し、仮の装備ティアを削除。',
          zh: '技能说明以读取触发标记的被动命名该标记，并移除占位的装备阶级。',
        },
      },
    ],
  },
  {
    date: '2026-10-31',
    title: { en: 'Scene playback rebuilt', ko: '장면 재생 개편', ja: 'シーン再生の刷新', zh: '场景播放重做' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Desire and Affection scenes now follow the game\'s own playback, including returning to idle after each reaction.',
          ko: '데자이어·어펙션 장면을 게임과 같은 방식으로 재생, 반응 후 대기 동작 복귀 포함',
          ja: 'デザイア・アフェクションのシーンをゲーム本来の再生方法に。リアクション後の待機への復帰も含む。',
          zh: '欲望与好感场景现按游戏自身方式播放，包括每次反应后回到待机。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Chibis gallery adds the ascended sprites of the Halloween ghosts.',
          ko: '치비 갤러리에 할로윈 유령의 승천 스프라이트 추가',
          ja: 'SDギャラリーにハロウィンの幽霊の成仏スプライトを追加。',
          zh: 'Q版图库新增万圣节幽灵的升天图。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The old GitHub Pages address now redirects to mad.altterisk.cc.',
          ko: '기존 GitHub Pages 주소를 mad.altterisk.cc로 자동 연결',
          ja: '旧GitHub Pagesのアドレスをmad.altterisk.ccへ転送。',
          zh: '旧的GitHub Pages地址现重定向至mad.altterisk.cc。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Planner clear list opens one chapter at a time.',
          ko: '플래너 클리어 목록에서 챕터를 하나씩 열도록 변경',
          ja: 'プランナーのクリア一覧で章を1つずつ開くように変更。',
          zh: '规划器通关列表一次展开一个章节。',
        },
      },
    ],
  },
  {
    date: '2026-10-30',
    title: { en: 'Cleaner links', ko: '간결한 링크', ja: 'すっきりしたリンク', zh: '更简洁的链接' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Character and event pages have their own short links.',
          ko: '캐릭터·이벤트 페이지에 전용 짧은 링크 제공',
          ja: 'キャラクター・イベントページに専用の短いリンク。',
          zh: '角色和活动页面拥有各自的短链接。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Character member popups open below their button on phones, so they stay on screen.',
          ko: '휴대폰에서 캐릭터 소속 팝업이 버튼 아래에 열려 화면을 벗어나지 않도록 수정',
          ja: 'スマートフォンでキャラクターの所属メンバーのポップアップがボタンの下に開き、画面からはみ出さないよう修正。',
          zh: '在手机上，角色成员弹窗在按钮下方打开，不会超出屏幕。',
        },
      },
    ],
  },
  {
    date: '2026-10-26',
    title: { en: 'Video capture fix', ko: '영상 녹화 수정', ja: '動画録画の修正', zh: '视频录制修复' },
    entries: [
      {
        kind: 'fix',
        text: {
          en: 'Video capture in Chrome records takes that have no sound playing.',
          ko: 'Chrome에서 소리가 재생되지 않는 장면도 영상 녹화 가능',
          ja: 'Chromeで音が鳴っていないシーンも動画で録画可能に。',
          zh: 'Chrome中无声音播放的片段也能录制视频。',
        },
      },
    ],
  },
  {
    date: '2026-10-24',
    title: { en: 'Summon simulator', ko: '호출 시뮬레이터', ja: '呼出シミュレーター', zh: '召唤模拟器' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Summon simulator with the game\'s rates, the summon cutscene and pull statistics.',
          ko: '호출 시뮬레이터 추가: 게임 확률, 호출 연출, 호출 통계',
          ja: 'ゲームの確率、呼出演出、呼出統計付きの呼出シミュレーター。',
          zh: '召唤模拟器，含游戏概率、召唤演出和抽取统计。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skill conditions name their states in the site language, without stray colour tags.',
          ko: '스킬 조건의 상태 이름을 사이트 언어로 표시, 색상 태그 노출 수정',
          ja: 'スキル条件の状態名をサイトの言語で表示し、色タグが表示される問題を修正。',
          zh: '技能条件以网站语言显示状态名，不再出现多余的颜色标签。',
        },
      },
    ],
  },
  {
    date: '2026-10-23',
    title: { en: 'Spoiler setting and scene improvements', ko: '스포일러 설정과 장면 개선', ja: 'ネタバレ設定とシーンの改善', zh: '剧透设置与场景改进' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Spoiler setting: unreleased units and content that has not started stay hidden until you choose to show them.',
          ko: '스포일러 설정 추가: 미출시 유닛과 시작 전 콘텐츠를 직접 표시하기 전까지 숨김',
          ja: 'ネタバレ設定: 未実装のユニットと開始前のコンテンツは、表示を選ぶまで非表示。',
          zh: '剧透设置: 未上线的单位和尚未开始的内容会保持隐藏，直到你选择显示。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Scenes gain an Advance button, and play their commands, voices and reaction fades as the game does.',
          ko: '장면에 진행 버튼 추가, 명령·보이스·반응 페이드를 게임과 같이 재생',
          ja: 'シーンに進むボタンを追加し、命令・ボイス・リアクションのフェードをゲームと同じように再生。',
          zh: '场景新增前进按钮，并按游戏方式播放指令、语音和反应淡出。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Readable skill text is more natural.',
          ko: '쉬운 스킬 설명을 더 자연스럽게 개선',
          ja: 'わかりやすいスキル説明をより自然に。',
          zh: '易读的技能说明更加自然。',
        },
      },
    ],
  },
  {
    date: '2026-10-22',
    title: { en: 'Kouchou (Halloween), Party, readable skills and battle tools', ko: '홍접(할로윈), 파티, 쉬운 스킬 설명과 전투 도구', ja: 'コウチョウ（ハロウィン）、パーティ、わかりやすいスキル説明と戦闘ツール', zh: '红蝶（万圣节）、队伍、易读技能与战斗工具' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0075',
        text: {
          en: 'Kouchou (Halloween) added, with her Affection and Desire scenes, mini rig and voice.',
          ko: '홍접(할로윈) 추가, 어펙션·데자이어 장면과 미니 캐릭터, 보이스 포함',
          ja: 'コウチョウ（ハロウィン）を追加。アフェクション・デザイアのシーン、ミニリグ、ボイスを含む。',
          zh: '新增红蝶（万圣节），包含好感与欲望场景、迷你模型和语音。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: '1.10.3 data: new standing rigs (including Yomi and the Halloween aberrant spirits), event stages, story and enemies.',
          ko: '1.10.3 데이터: 신규 스탠딩(요미, 할로윈 원령 등), 이벤트 스테이지, 스토리, 적 추가',
          ja: '1.10.3のデータ: 新しい立ち絵リグ（ヨミ、ハロウィンの怨霊など）、イベントステージ、ストーリー、敵。',
          zh: '1.10.3数据: 新的立绘模型（包括尤米和万圣节异形灵）、活动关卡、剧情和敌人。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Party page: save teams for Conquest, Arena and Nemesis groups, share them as a code and save them as an image.',
          ko: '파티 페이지 추가: 작전·아레나·네메시스 그룹별 팀 저장, 코드로 공유, 이미지 저장',
          ja: 'パーティページ: 制覇・アリーナ・ネメシスのグループ別にチームを保存し、コードで共有、画像で保存。',
          zh: '队伍页面: 按制霸、竞技场和涅墨西斯分组保存队伍，可分享为代码或保存为图片。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skills read in plain language, with a switch between Readable, In-game buffs and Game details.',
          ko: '스킬을 쉬운 설명으로 표시, 쉬운 설명·게임 버프 정보·상세 데이터 전환 가능',
          ja: 'スキルをわかりやすい言葉で表示。わかりやすい説明・ゲーム内バフ情報・詳細データを切り替え可能。',
          zh: '技能以通俗语言说明，可在易读、游戏内增益和游戏详情之间切换。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill details: when each hit fires, how damage splits across hits, proc chances, where dashes land, and each part of a multi-effect buff with its own value.',
          ko: '스킬 상세: 타격 발동 시점, 타격별 피해 비율, 발동 확률, 돌진 착지 위치, 복합 버프의 효과별 수치 표시',
          ja: 'スキル詳細: 各ヒットの発動タイミング、ヒットごとのダメージ配分、発動確率、突進の着地点、複合バフの効果ごとの数値。',
          zh: '技能详情: 每段命中的触发时机、伤害在各段间的分配、触发概率、冲刺落点，以及复合增益各部分的数值。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'DPS comparison: expected damage and healing per second of each unit against a target’s defence, evasion and other stats, including skill conditions.',
          ko: 'DPS 비교 페이지 추가: 대상의 방어·회피 등 스탯에 따른 유닛별 초당 피해·치유 기대값, 스킬 조건 반영',
          ja: 'DPS比較: 対象の防御・回避などのステータスに対するユニットごとの秒間ダメージ・回復の期待値。スキル条件も反映。',
          zh: 'DPS对比: 每个单位针对目标防御、闪避等属性的期望秒伤与秒治疗，计入技能条件。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle field guide: field size, start positions, where units stop to attack and hit radius, with an AoE checker linked from every area skill.',
          ko: '전장 가이드 추가: 전장 크기, 시작 위치, 공격 정지 위치와 피격 반경, 범위 스킬에서 바로 여는 범위 확인 도구',
          ja: '戦場ガイド: 戦場の大きさ、開始位置、攻撃のために止まる位置と当たり判定の半径。範囲スキルから開ける範囲チェッカー付き。',
          zh: '战场指南: 战场大小、起始位置、单位停下攻击的位置和受击半径，各范围技能均可链接到范围检查器。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stages and Nemesis: boss skill rotations with their conditions, room summaries, and enemy size and stationary badges.',
          ko: '스테이지·네메시스: 보스 스킬 순서와 조건, 구역 요약, 적 크기·이동 안 함 표시',
          ja: 'ステージとネメシス: 条件付きのボスのスキルローテーション、エリアの概要、敵のサイズと移動しないバッジ。',
          zh: '关卡与涅墨西斯: 首领的技能轮转及其条件、房间概要，以及敌人体型和不移动标记。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Character pages show line order, approach distance and hit radius.',
          ko: '캐릭터 페이지에 배치 순서, 접근 거리, 피격 반경 표시',
          ja: 'キャラクターページに配置順、接近距離、当たり判定の半径を表示。',
          zh: '角色页面显示站位顺序、接近距离和受击半径。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Planner: choose the route (Greedy or Fewest runs), use selection boxes, and trade lower skill materials up.',
          ko: '플래너: 경로 선택(탐욕·최소 주행), 선택 상자 사용, 하위 스킬 재료 상위 교환',
          ja: 'プランナー: ルートの選択（貪欲法・最少周回）、選択ボックスの使用、下位のスキル素材を上位に交換。',
          zh: '规划器: 选择路线（贪心或最少次数），使用自选箱，并将低级技能材料兑换为高级。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Mini viewer records video; the skin viewer camera can be locked so drags reach the character.',
          ko: '미니 뷰어 영상 녹화 추가, 스킨 뷰어 카메라 고정으로 드래그가 캐릭터에 전달',
          ja: 'ミニビューアで動画録画。スキンビューアのカメラを固定してドラッグをキャラクターに届けられるように。',
          zh: '迷你查看器可录制视频；皮肤查看器的镜头可锁定，使拖动作用于角色。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event pages show attendance rewards and draw bonuses.',
          ko: '이벤트 페이지에 출석 보상과 누적 뽑기 보상 표시',
          ja: 'イベントページにログイン報酬と累計ガチャ報酬を表示。',
          zh: '活动页面显示签到奖励和抽取累计奖励。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story-only characters are named in Korean and English, including Hiyori, Dorothea and the Academy Cadets.',
          ko: '스토리 전용 캐릭터 이름을 한국어·영어로 표시 (히요리, 도로테아, 아카데미 생도 등)',
          ja: 'ストーリー専用キャラクターの名前を韓国語・英語で表示（ヒヨリ、ドロテア、アカデミー生徒など）。',
          zh: '仅在剧情中登场的角色以韩语和英语命名，包括日和、多罗特娅和学院学员。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Yomi shows her own portrait; emotes sit in the right place; Claire’s mini cut-in camera fixed.',
          ko: '요미 초상화 수정, 이모트 위치 수정, 클레어 미니 컷인 카메라 수정',
          ja: 'ヨミの肖像を修正、エモートの位置を修正、クレアのミニカットインのカメラを修正。',
          zh: '尤米显示自己的头像；表情位置正确；修复克莱尔迷你插画的镜头。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Unreleased units show their level-1 stats, marked as subject to change.',
          ko: '미출시 유닛의 1레벨 스탯 표시, 변경될 수 있음을 안내',
          ja: '未実装ユニットのレベル1のステータスを、変更の可能性ありとして表示。',
          zh: '未上线单位显示1级属性，并标注可能变动。',
        },
      },
    ],
  },
  {
    date: '2026-10-16',
    title: { en: 'Artists, battle formulas and enemy stats', ko: '일러스트레이터, 전투 공식, 적 스탯', ja: 'イラストレーター、戦闘の計算式、敵のステータス', zh: '画师、战斗公式与敌人属性' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Stage enemies show their stats at the wave level, with a level slider.',
          ko: '스테이지 적의 웨이브 레벨 기준 스탯 표시, 레벨 조절 가능',
          ja: 'ステージの敵をWAVEのレベルでのステータスで表示し、レベルスライダーで調整可能に。',
          zh: '关卡敌人按波次等级显示属性，并附等级滑块。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Mini skill cut-ins: the full-screen backdrop (mist, vortex, transitions) now plays; effects follow the bones they are attached to (Isabel’s eye glow now sits on her eyes); glows blend additively; 3D effect meshes draw as meshes.',
          ko: '미니 스킬 컷인: 전체 화면 배경 이펙트(안개, 소용돌이, 전환) 재생, 이펙트가 연결된 본을 따라감(이사벨의 눈 이펙트 위치 수정), 빛 이펙트 가산 혼합, 3D 이펙트 메시 표시',
          ja: 'ミニスキルカットイン: 全画面の背景エフェクト（霧、渦、トランジション）を再生。エフェクトが付いたボーンに追従（イザベルの目の光が目の位置に）。光は加算合成。3Dエフェクトのメッシュをメッシュとして描画。',
          zh: '迷你技能插画: 全屏背景（雾气、漩涡、转场）现可播放；特效跟随所附骨骼（伊莎贝尔的眼部光芒位于眼睛上）；光效以叠加方式混合；3D特效网格按网格绘制。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Mini skill cut-ins now use the game’s own cut-in camera (zoom and pan), so the character and effects are framed as in game; full-screen effects and particle sizes follow the game’s scaling; glow sprites keep the game’s on-screen angle.',
          ko: '미니 스킬 컷인이 게임의 컷인 카메라(확대·이동)를 그대로 사용해 캐릭터와 이펙트가 게임과 같은 구도로 표시, 전체 화면 이펙트와 파티클 크기도 게임 기준으로 적용, 발광 스프라이트가 게임과 같은 화면 각도를 유지',
          ja: 'ミニスキルカットインがゲームのカットインカメラ（ズーム・パン）を使うようになり、キャラクターとエフェクトがゲームと同じ構図に。全画面エフェクトとパーティクルのサイズもゲームのスケールに準拠し、光のスプライトはゲームと同じ画面上の角度を保つ。',
          zh: '迷你技能插画现使用游戏自身的插画镜头（缩放和平移），角色和特效的构图与游戏一致；全屏特效和粒子尺寸遵循游戏缩放；光效精灵保持游戏中的屏幕角度。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Affection and Desire scenes hold each voiced line until its voice ends, so lines no longer skip and voices are no longer cut off.',
          ko: '애정·욕망 씬에서 음성이 있는 대사는 음성이 끝날 때까지 유지되어 대사 건너뜀과 음성 끊김 수정',
          ja: 'アフェクション・デザイアのシーンで、ボイス付きのセリフはボイスが終わるまで表示され、セリフの飛ばしやボイスの途切れを修正。',
          zh: '好感与欲望场景中，有语音的台词会保持到语音结束，不再跳过台词或截断语音。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Affection scenes lip-sync: the mouth opens and closes with the voice, as in game.',
          ko: '애정 씬 립싱크: 게임과 같이 음성에 맞춰 입이 움직임',
          ja: 'アフェクションのシーンでリップシンク: ゲームと同じくボイスに合わせて口が動く。',
          zh: '好感场景口型同步: 嘴巴随语音开合，与游戏一致。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Enemies whose attribute a wave overrides now show the overridden attribute.',
          ko: '웨이브에서 속성이 변경되는 적의 속성 표시 수정',
          ja: 'WAVEで属性が上書きされる敵に、上書き後の属性を表示。',
          zh: '被波次覆盖属性的敌人现显示覆盖后的属性。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Battle formulas page: how a hit is resolved — evasion, critical, defence, penetration, attribute, damage reduction, level gap, damage over time, healing and status chances.',
          ko: '전투 공식 페이지 추가: 회피, 치명, 방어, 관통, 속성, 피해 감소, 레벨 차이, 지속 피해, 치유, 상태 이상 확률 계산 방식',
          ja: '戦闘の計算式ページ: 回避、会心、防御、貫通、属性、被ダメージ軽減、レベル差、継続ダメージ、回復、状態異常確率による1ヒットの決まり方。',
          zh: '战斗公式页面: 一次命中的结算方式——闪避、暴击、防御、穿透、属性、伤害减免、等级差、持续伤害、治疗和状态概率。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Less-used pages moved under Etc. in the top bar.',
          ko: '자주 쓰지 않는 페이지는 상단 메뉴의 기타로 이동',
          ja: 'あまり使わないページを上部バーの「その他」に移動。',
          zh: '较少使用的页面移至顶栏的「其他」中。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Artists page: every credited illustrator with their pixiv, X and other links, and the characters they drew. The artist on a character page links to it.',
          ko: '일러스트레이터 페이지 추가: 참여 일러스트레이터별 pixiv·X 등 링크와 담당 캐릭터. 캐릭터 페이지의 일러스트레이터에서 바로 이동',
          ja: 'イラストレーターページ: クレジットされたイラストレーターごとのpixiv・Xなどのリンクと担当キャラクター。キャラクターページのイラストからリンク。',
          zh: '画师页面: 每位署名画师的pixiv、X等链接及其绘制的角色。角色页面上的画师可链接至此。',
        },
      },
    ],
  },
  {
    date: '2026-10-14',
    title: { en: 'Nemesis, Arena, rewards and shops', ko: '네메시스, 아레나, 보상과 상점', ja: 'ネメシス、アリーナ、報酬とショップ', zh: '涅墨西斯、竞技场、奖励与商店' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Nemesis lists every season, past and upcoming: best-score, final-tier and mission rewards, and the boss effects of each zone. What repeats between seasons shows once, with the differences behind a chevron.',
          ko: '네메시스 전 시즌(지난·예정 포함) 표시: 최고 점수·최종 티어·미션 보상과 구역별 보스 효과. 시즌 간 반복되는 내용은 한 번만, 차이는 펼쳐서 확인',
          ja: 'ネメシスで過去・予定を含む全シーズンを表示: 最高スコア・最終ティア・ミッションの報酬と、ゾーンごとのボス効果。シーズン間で共通の内容は1回だけ表示し、違いは開いて確認。',
          zh: '涅墨西斯列出所有赛季（含过去与即将开始）: 最高分、最终段位和任务奖励，以及各区域的首领效果。赛季间重复的内容只显示一次，差异折叠在箭头后。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Arena added under Events & Stages: every season on one page, with its season effects, tiers, and in-season and season-end rewards.',
          ko: '이벤트·스테이지에 아레나 추가: 모든 시즌을 한 페이지에서 시즌 효과, 티어, 시즌 중·시즌 종료 보상과 함께 표시',
          ja: 'イベント・ステージにアリーナを追加: 全シーズンを1ページで、シーズン効果、ティア、シーズン中とシーズン終了の報酬付きで表示。',
          zh: '活动与关卡下新增竞技场: 所有赛季集中在一页，含赛季效果、段位以及赛季中和赛季结束奖励。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Shop page: Normal, Memory, Nemesis, Arena, Exchange, mileage and event shops, with prices, purchase limits and the next reset time.',
          ko: '상점 페이지 추가: 일반·메모리·네메시스·아레나·교환·마일리지·이벤트 상점의 가격, 구매 제한, 다음 초기화 시간',
          ja: 'ショップページ: 一般・メモリー・ネメシス・アリーナ・交換・マイレージ・イベントのショップの価格、購入制限、次回リセット時刻。',
          zh: '商店页面: 普通、记忆、涅墨西斯、竞技场、兑换、里程和活动商店，含价格、购买上限和下次重置时间。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Rewards page: daily quests, achievements, event missions and the support passes, with every reward.',
          ko: '보상 페이지 추가: 일일 퀘스트, 업적, 이벤트 미션, 지원 패스와 각 보상',
          ja: '報酬ページ: デイリークエスト、実績、イベントミッション、サポートパスとそのすべての報酬。',
          zh: '奖励页面: 每日任务、成就、活动任务和支援通行证，以及全部奖励。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'An event in its last week shows as Exchange only: its stages have closed and only the shop still takes the event currency.',
          ko: '마지막 주의 이벤트는 "교환만 가능"으로 표시: 스테이지는 종료되고 상점에서만 이벤트 재화 사용 가능',
          ja: '最終週のイベントは「交換のみ」と表示: ステージは終了し、ショップでのみイベント通貨を使える。',
          zh: '最后一周的活动显示为「仅兑换」: 关卡已关闭，只有商店仍接受活动货币。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'MochiTalk tab on character pages: bond chats, Bond Stories and their unlock rewards.',
          ko: '캐릭터 페이지에 모찌톡 탭 추가: 인연 대화, 인연 스토리와 해금 보상',
          ja: 'キャラクターページにもちトークタブ: 絆トーク、絆ストーリーと解放報酬。',
          zh: '角色页面的MochiTalk标签页: 羁绊聊天、羁绊故事及其解锁奖励。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Jukebox: play every BGM track in the game.',
          ko: '주크박스 추가: 게임의 모든 BGM 재생',
          ja: 'ジュークボックス: ゲーム内のすべてのBGMを再生。',
          zh: '点唱机: 播放游戏中所有BGM。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Affection scenes play their voice lines.',
          ko: '어펙션 장면에서 보이스 재생',
          ja: 'アフェクションのシーンでボイスを再生。',
          zh: '好感场景播放语音台词。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Max and Min buttons set a character’s levels in one click.',
          ko: '최대·최소 버튼으로 캐릭터 레벨을 한 번에 설정',
          ja: '最大・最小ボタンでキャラクターのレベルをワンクリックで設定。',
          zh: '最大与最小按钮一键设定角色等级。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Viewer: drag zones are drawn in a different colour from tap zones, and the info box on the canvas can be turned off.',
          ko: '뷰어: 드래그 영역을 터치 영역과 다른 색으로 표시, 캔버스 정보 박스 숨기기 가능',
          ja: 'ビューア: ドラッグ範囲をタップ範囲と別の色で表示し、キャンバス上の情報ボックスを非表示にできるように。',
          zh: '查看器: 拖动区域与点击区域以不同颜色绘制，画布上的信息框可关闭。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Breadcrumbs on stage pages; the stage search and the character page tab are kept in the link.',
          ko: '스테이지 페이지에 경로 표시, 스테이지 검색어와 캐릭터 페이지 탭을 링크에 유지',
          ja: 'ステージページにパンくずリスト。ステージの検索語とキャラクターページのタブをリンクに保持。',
          zh: '关卡页面显示面包屑导航；关卡搜索和角色页面标签页会保留在链接中。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Story text shows its emphasis and furigana; leftover formatting tags are gone.',
          ko: '스토리 텍스트의 강조·루비 표시, 남아 있던 서식 태그 제거',
          ja: 'ストーリーのテキストで強調とルビを表示し、残っていた書式タグを削除。',
          zh: '剧情文本显示强调和注音；残留的格式标签已清除。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Skins, voice and music fall back to a second source when the first fails to load.',
          ko: '스킨·보이스·음악이 첫 번째 경로에서 불러오지 못하면 두 번째 경로로 재시도',
          ja: 'スキン・ボイス・音楽が最初の取得先で読み込めない場合、2つ目の取得先を使う。',
          zh: '皮肤、语音和音乐在首个来源加载失败时改用第二个来源。',
        },
      },
    ],
  },
  {
    date: '2026-10-09',
    title: { en: 'Home, events, story and items', ko: '홈, 이벤트, 스토리와 아이템', ja: 'ホーム、イベント、ストーリーとアイテム', zh: '主页、活动、剧情与道具' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Home page with what is running now: events, pickup banners and seasonal content, with countdowns. The viewer moved to its own page; old links still work.',
          ko: '진행 중인 이벤트·픽업 배너·시즌 콘텐츠와 남은 시간을 보여주는 홈 추가. 뷰어는 별도 페이지로 이동했으며 기존 링크도 그대로 열립니다.',
          ja: '開催中のイベント、ピックアップ呼出、シーズンコンテンツを残り時間付きで表示するホーム。ビューアは専用ページに移動し、以前のリンクもそのまま開けます。',
          zh: '主页展示当前进行中的内容: 活动、UP召唤和赛季内容，附倒计时。查看器移至独立页面；旧链接仍可使用。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A page for each event: its story, bonus partners with their drop bonus, and the exchange shop or draw steps.',
          ko: '이벤트별 페이지 추가: 스토리, 보너스 파트너와 드롭 보너스, 교환 상점 또는 뽑기 단계',
          ja: 'イベントごとのページ: ストーリー、ボーナスパートナーとドロップボーナス、交換ショップまたはガチャの段階。',
          zh: '每个活动的页面: 剧情、加成伙伴及其掉落加成，以及兑换商店或抽取阶段。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Story reader: main, event and Nemesis story as text.',
          ko: '스토리 열람: 메인·이벤트·네메시스 스토리를 텍스트로 제공',
          ja: 'ストーリーリーダー: メイン・イベント・ネメシスのストーリーをテキストで。',
          zh: '剧情阅读器: 以文本阅读主线、活动和涅墨西斯剧情。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Item list and item pages: where each item comes from, what uses it, and your Planner count, editable in place.',
          ko: '아이템 목록과 아이템 페이지 추가: 획득처, 사용처, 플래너 보유 수량을 바로 수정',
          ja: 'アイテム一覧とアイテムページ: 各アイテムの入手先、用途、プランナーの所持数をその場で編集。',
          zh: '道具列表和道具页面: 每个道具的来源、用途以及规划器中的数量，可直接编辑。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Infinity Archive seasons and Game Packs, under Ascent with Basic and Core Archive.',
          ko: '어센트에 무한 아카이브 시즌과 게임 팩 추가, 기본·코어 아카이브와 함께 표시',
          ja: 'インフィニティ・アーカイブのシーズンとゲームパックを、ベーシック・アーカイブ、コア・アーカイブと並べてアセントに追加。',
          zh: '无限档案的赛季和游戏包，与基础档案、核心档案一起归入攀升。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Voice lines tab on each character, with playback.',
          ko: '캐릭터별 보이스 탭 추가, 재생 지원',
          ja: 'キャラクターごとのボイスタブ（再生対応）。',
          zh: '每个角色的语音标签页，支持播放。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each skill shows its use time and delay.',
          ko: '스킬별 사용 시간과 딜레이 표시',
          ja: 'スキルごとに使用時間とディレイを表示。',
          zh: '每个技能显示使用时间和延迟。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Filter characters by artist; the artist on a character page links to it.',
          ko: '일러스트레이터별 캐릭터 필터 추가, 캐릭터 페이지의 일러스트레이터에서 바로 이동',
          ja: 'イラストレーターでキャラクターを絞り込み。キャラクターページのイラストからリンク。',
          zh: '按画师筛选角色；角色页面上的画师可链接至此。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Game text in all seven of the game’s languages, chosen separately from the site language.',
          ko: '게임 텍스트를 게임의 7개 언어로 표시, 사이트 언어와 별도로 선택',
          ja: 'ゲームテキストをゲームの7言語すべてで表示。サイトの言語とは別に選択。',
          zh: '游戏文本支持游戏全部七种语言，与网站语言分开选择。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage and story cards share one art size.',
          ko: '스테이지·스토리 카드 아트 크기 통일',
          ja: 'ステージとストーリーのカードのアートサイズを統一。',
          zh: '关卡和剧情卡片使用统一的图片尺寸。',
        },
      },
    ],
  },
  {
    date: '2026-10-08',
    title: { en: 'Isabel, Aura Infusion and 1.9.7', ko: '이자벨, 성력 주입과 1.9.7', ja: 'イザベル、晟力注入と1.9.7', zh: '伊莎贝尔、晟气注入与1.9.7' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0040',
        text: { en: 'Isabel added.', ko: '이자벨 추가', ja: 'イザベルを追加。', zh: '新增伊莎贝尔。' },
      },
      {
        kind: 'scene',
        code: 'CH0040',
        text: {
          en: 'Isabel’s Affection and Desire scenes and voice added.',
          ko: '이자벨의 어펙션·데자이어 장면과 보이스 추가',
          ja: 'イザベルのアフェクション・デザイアのシーンとボイスを追加。',
          zh: '新增伊莎贝尔的好感与欲望场景和语音。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Aura Infusion: every character’s Surface and Deep paths, with their bonuses and costs, in the stat calculator and the Planner.',
          ko: '성력 주입: 캐릭터별 표층·심부 경로의 보너스와 비용을 스탯 계산기와 플래너에 추가',
          ja: '晟力注入: 全キャラクターの表層経路・深部経路のボーナスとコストを、ステータス計算機とプランナーに追加。',
          zh: '晟气注入: 所有角色的表层与深层路线及其加成和消耗，加入属性计算器和规划器。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Parcel Raid supply run added; it drops the Aura Infusion material.',
          ko: '성력 주입 재료를 주는 특별 조달 택배 털이 추가',
          ja: '晟力注入の素材がドロップする特別調達「宅配荒らし」を追加。',
          zh: '新增特别采购「快递劫掠」，掉落晟气注入材料。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Bloody Mary Go Round event stages and new Umbra Dei and Marisquerade seasons added.',
          ko: 'Bloody Mary Go Round 이벤트 스테이지와 새로운 움브라 데이·마리스커레이드 시즌 추가',
          ja: 'Bloody Mary Go Roundのイベントステージと、ウンブラ・デイ、マリスカレードの新シーズンを追加。',
          zh: '新增Bloody Mary Go Round活动关卡，以及翁布拉·戴和玛丽假面舞会的新赛季。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.9.7.',
          ko: '게임 버전 1.9.7 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.9.7のコンテンツに対応しました。',
          zh: '内容支持更新至游戏版本1.9.7。',
        },
      },
    ],
  },
  {
    date: '2026-09-22',
    title: { en: 'Rana and 1.8.3', ko: '라나와 1.8.3', ja: 'ラナと1.8.3', zh: '拉娜与1.8.3' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0052',
        text: { en: 'Rana added.', ko: '라나 추가', ja: 'ラナを追加。', zh: '新增拉娜。' },
      },
      {
        kind: 'scene',
        code: 'CH0052',
        text: {
          en: 'Rana’s Affection and Desire scenes and voice added.',
          ko: '라나의 어펙션·데자이어 장면과 보이스 추가',
          ja: 'ラナのアフェクション・デザイアのシーンとボイスを追加。',
          zh: '新增拉娜的好感与欲望场景和语音。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'PLEASE SAVE ME! event stages and new Marisquerade stages added.',
          ko: 'PLEASE SAVE ME! 이벤트 스테이지와 새로운 마리스커레이드 스테이지 추가',
          ja: 'PLEASE SAVE ME!のイベントステージとマリスカレードの新ステージを追加。',
          zh: '新增PLEASE SAVE ME!活动关卡和玛丽假面舞会新关卡。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.8.3.',
          ko: '게임 버전 1.8.3 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.8.3のコンテンツに対応しました。',
          zh: '内容支持更新至游戏版本1.8.3。',
        },
      },
    ],
  },
  {
    date: '2026-09-10',
    title: { en: 'Drama scenes and 1.7.3', ko: '드라마 장면과 1.7.3', ja: 'ドラマのシーンと1.7.3', zh: '剧情场景与1.7.3' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0058',
        text: { en: 'Bianca added.', ko: '비앙카 추가', ja: 'ビアンカを追加。', zh: '新增比安卡。' },
      },
      {
        kind: 'scene',
        code: 'CH0058',
        text: {
          en: 'Bianca’s skins, scenes and voice stay locked for 14 days, as the existing policy has it.',
          ko: '비앙카의 스킨·장면·보이스는 기존 정책대로 14일간 잠금',
          ja: 'ビアンカのスキン・シーン・ボイスは、既存の方針どおり14日間ロック。',
          zh: '比安卡的皮肤、场景和语音按现行规定锁定14天。',
        },
      },
      {
        kind: 'scene',
        text: {
          en: 'Static Drama scenes can now be opened in the viewer.',
          ko: '정적 드라마 장면을 이제 뷰어에서 열 수 있습니다.',
          ja: '静止画のドラマシーンをビューアで開けるようになりました。',
          zh: '静态剧情场景现可在查看器中打开。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Content support updated for game version 1.7.3.',
          ko: '게임 버전 1.7.3 콘텐츠 지원을 업데이트했습니다.',
          ja: 'ゲームバージョン1.7.3のコンテンツに対応しました。',
          zh: '内容支持更新至游戏版本1.7.3。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'The updater now reads the current live configuration correctly.',
          ko: '업데이터가 현재 라이브 설정을 올바르게 읽도록 수정했습니다.',
          ja: 'アップデーターが現在のライブ設定を正しく読み込むよう修正しました。',
          zh: '更新程序现能正确读取当前的线上配置。',
        },
      },
    ],
  },
  {
    date: '2026-08-27',
    title: { en: 'Estelle, and English', ko: '에스텔, 그리고 영어', ja: 'エステル、そして英語', zh: '艾丝黛尔与英语' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0033',
        text: { en: 'Estelle added.', ko: '에스텔 추가', ja: 'エステルを追加。', zh: '新增艾丝黛尔。' },
      },
      {
        kind: 'scene',
        code: 'CH0033',
        text: {
          en: 'Estelle’s skins, scenes and voice stay locked for 14 days, as the existing policy has it.',
          ko: '에스텔의 스킨·장면·보이스는 기존 정책대로 14일간 잠금',
          ja: 'エステルのスキン・シーン・ボイスは、既存の方針どおり14日間ロック。',
          zh: '艾丝黛尔的皮肤、场景和语音按现行规定锁定14天。',
        },
      },
      {
        kind: 'scene',
        code: 'CH0043',
        text: {
          en: 'Lafine’s scenes unlocked.',
          ko: '라피네 장면 잠금 해제',
          ja: 'ラフィネのシーンをロック解除。',
          zh: '拉菲娜的场景已解锁。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The game’s own English text everywhere, not just names.',
          ko: '이름 외 게임 자체 영어 텍스트 전체 적용',
          ja: '名前だけでなく、ゲーム本来の英語テキストを全体に適用。',
          zh: '全站使用游戏自带的英语文本，而不仅是名称。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Skill levels, equipment slots and lobby subtitles in both languages.',
          ko: '스킬 레벨별 설명·장비 슬롯·로비 자막 양쪽 언어 지원',
          ja: 'スキルレベル、装備スロット、ロビーの字幕を両言語に対応。',
          zh: '技能等级、装备栏和大厅字幕支持两种语言。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Stage search matches English names.',
          ko: '스테이지 검색 영어 이름 지원',
          ja: 'ステージ検索が英語名に対応。',
          zh: '关卡搜索支持英文名称。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A complete button on every plan row.',
          ko: '계획 항목별 완료 버튼 추가',
          ja: '計画の各行に完了ボタン。',
          zh: '每个计划行都有完成按钮。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'MADness in a Dream event stages.',
          ko: 'MADness in a Dream 이벤트 스테이지 추가',
          ja: 'MADness in a Dreamのイベントステージ。',
          zh: 'MADness in a Dream活动关卡。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Nemesis season 3, Umbra Dei.',
          ko: '네메시스 3시즌 움브라 데이 추가',
          ja: 'ネメシスのシーズン3、ウンブラ・デイ。',
          zh: '涅墨西斯第3赛季，翁布拉·戴。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Event history art on the stage list.',
          ko: '스테이지 목록 이벤트 기록 아트 추가',
          ja: 'ステージ一覧にイベント履歴のアート。',
          zh: '关卡列表显示活动历史图片。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Unclosed colour tags and line breaks showed as raw markup.',
          ko: '닫히지 않은 색상 태그·줄바꿈 태그가 원문 그대로 표시되던 문제를 수정했습니다.',
          ja: '閉じられていない色タグと改行タグがそのまま表示されていた問題を修正しました。',
          zh: '未闭合的颜色标签和换行曾显示为原始标记。',
        },
      },
    ],
  },
  {
    date: '2026-08-17',
    title: { en: 'The Planner', ko: '플래너', ja: 'プランナー', zh: '规划器' },
    entries: [
      {
        kind: 'feature',
        text: {
          en: 'Farm is now the Planner. Level, skills, equipment and star are one plan per unit, and star-up memories are farmed off the hard stages alongside every other material.',
          ko: '파밍이 플래너로 바뀌었습니다. 레벨·스킬·장비·성급을 유닛별 한 계획으로 관리하고, 승급에 필요한 메모리도 하드 스테이지에서 다른 재료와 함께 계산합니다.',
          ja: '周回はプランナーになりました。レベル・スキル・装備・★をユニットごとに1つの計画で管理し、★アップに必要なメモリーもほかの素材と一緒にハードステージから周回計算します。',
          zh: '刷图现已改为规划器。等级、技能、装备和星级为每个单位一份计划，升星所需的记忆与其他材料一起从困难关卡计算刷取。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Star-up planning: memories per star, what the memory shop charges as its price climbs, and how many days the hard stages take.',
          ko: '승급 계획 기능: 성급별 필요 메모리, 구매할수록 오르는 메모리 상점 가격, 하드 스테이지 파밍 예상 일수를 보여줍니다.',
          ja: '★アップの計画: ★ごとに必要なメモリー、購入するほど上がるメモリーショップの価格、ハードステージで何日かかるか。',
          zh: '升星规划: 每颗星所需的记忆、记忆商店随购买次数上涨的价格，以及困难关卡需要刷多少天。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Each unit opens a plan popup with a current and target column. Nothing is saved until you press Save.',
          ko: '유닛을 누르면 현재/목표 계획 팝업이 열립니다. 저장을 눌러야 반영됩니다.',
          ja: 'ユニットを開くと現在と目標の列がある計画ポップアップが開きます。保存を押すまで保存されません。',
          zh: '每个单位会打开一个含当前和目标两列的计划弹窗。按下保存前不会保存任何内容。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Priority, hide, complete and remove sit on the unit row, so the popup is only needed to edit.',
          ko: '우선순위·숨김·완료·삭제를 유닛 행에서 바로 사용할 수 있습니다.',
          ja: '優先・非表示・完了・削除はユニットの行にあり、ポップアップは編集のときだけ必要です。',
          zh: '优先、隐藏、完成和移除位于单位行上，弹窗仅用于编辑。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Inventory moved into a popup covering every material, both experience balances and every unit memory.',
          ko: '인벤토리가 팝업으로 바뀌었고, 모든 재료·경험치·메모리를 한곳에서 입력합니다.',
          ja: 'インベントリはポップアップになり、すべての素材、2種類の経験値、各ユニットのメモリーを入力できます。',
          zh: '库存移至弹窗中，涵盖所有材料、两种经验值余额和每个单位的记忆。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'How many of a unit’s memories you hold can be typed straight into her plan, next to what she still needs.',
          ko: '해당 유닛의 보유 메모리 수를 계획 팝업에서 바로 입력할 수 있습니다. 부족한 수량 옆에 표시됩니다.',
          ja: 'ユニットのメモリーの所持数を、まだ必要な数の横で計画に直接入力できます。',
          zh: '可直接在计划中输入持有的单位记忆数量，紧挨着仍需的数量。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The unit list shows what a plan consumes without opening it: a total needed-over-held panel above the list, and a per-unit breakdown on each row. Both collapse.',
          ko: '유닛 목록에서 계획을 열지 않아도 소비량을 볼 수 있습니다. 목록 위의 총 필요/보유 패널과 유닛별 내역이 각각 접힙니다.',
          ja: 'ユニット一覧で計画を開かずに消費量を確認: 一覧上部の合計必要数/所持数パネルと、各行のユニットごとの内訳。どちらも折りたためます。',
          zh: '单位列表无需打开计划即可看到其消耗: 列表上方的需要/持有总计面板，以及每行的单位明细。两者均可折叠。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'The Clears tab is one collapsed accordion per zone, each showing its own recorded count.',
          ko: '클리어 탭이 존별 아코디언으로 바뀌고, 각 존의 기록 수를 표시합니다.',
          ja: 'クリアタブはゾーンごとに折りたたまれたアコーディオンになり、それぞれの記録数を表示します。',
          zh: '通关标签页按区域分为折叠的手风琴，各自显示记录次数。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'A four-step tour opens the first time you use the Planner, and this changelog opens once per update.',
          ko: '플래너를 처음 사용할 때 4단계 가이드가 표시되며, 업데이트마다 이 변경사항이 한 번 표시됩니다.',
          ja: 'プランナーを初めて使うときに4ステップのガイドが開き、この更新履歴はアップデートごとに1回表示されます。',
          zh: '首次使用规划器时会打开四步引导，此更新日志每次更新时显示一次。',
        },
      },
      {
        kind: 'fix',
        code: 'CH0043',
        text: {
          en: 'Lafine’s missing art now shows: her memory, cut-in, ultimate icon and scene thumbnails.',
          ko: '표시되지 않던 라피네의 아트를 추가했습니다. 메모리·컷인·궁극기 아이콘·시나리오 썸네일.',
          ja: '表示されていなかったラフィネのアートを表示: メモリー、カットイン、必殺技アイコン、シーンのサムネイル。',
          zh: '拉菲娜缺失的图片现已显示: 她的记忆、插画、终极技能图标和场景缩略图。',
        },
      },
      {
        kind: 'fix',
        code: 'CH0043',
        text: {
          en: 'Lafine’s date venues were missing from her profile.',
          ko: '라피네의 데이트 장소가 프로필에 표시되지 않던 문제를 수정했습니다.',
          ja: 'ラフィネのデート場所がプロフィールに表示されていなかった問題を修正。',
          zh: '拉菲娜的约会地点此前未在个人资料中显示。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Cash Crush Rush was missing its logo, currency and ticket art, and the raid stage had no art at all.',
          ko: '캐시 크러시 러시의 로고·재화·티켓 아트와 레이드 스테이지 아트가 누락되어 있던 문제를 수정했습니다.',
          ja: 'キャッシュクラッシュラッシュのロゴ・通貨・チケットのアートが欠けており、レイドステージにアートがなかった問題を修正。',
          zh: 'Cash Crush Rush此前缺少标志、货币和票券图片，突袭关卡完全没有图片。',
        },
      },
      {
        kind: 'fix',
        text: {
          en: 'Item slots with no grade — every character memory among them — were drawn without their ribbon.',
          ko: '등급이 없는 아이템 슬롯에 리본이 표시되지 않던 문제를 수정했습니다. 캐릭터 메모리가 모두 여기 해당합니다.',
          ja: '等級のないアイテムスロット（キャラクターのメモリーはすべてこれ）にリボンが表示されていなかった問題を修正。',
          zh: '没有等级的道具栏（包括所有角色记忆）此前未显示其缎带。',
        },
      },
    ],
  },
  {
    date: '2026-08-13',
    title: { en: 'Lafine, sharing and recording', ko: '라피네, 공유와 녹화', ja: 'ラフィネ、共有と録画', zh: '拉菲娜、分享与录制' },
    entries: [
      {
        kind: 'unit',
        code: 'CH0043',
        text: { en: 'Lafine added.', ko: '라피네 추가', ja: 'ラフィネを追加。', zh: '新增拉菲娜。' },
      },
      {
        kind: 'scene',
        code: 'CH0043',
        text: {
          en: 'Lafine’s scenes stay locked for 14 days, as the existing policy has it.',
          ko: '라피네의 장면은 기존 정책대로 14일간 잠금',
          ja: 'ラフィネのシーンは、既存の方針どおり14日間ロック。',
          zh: '拉菲娜的场景按现行规定锁定14天。',
        },
      },
      {
        kind: 'scene',
        code: 'CH0068',
        text: {
          en: 'Claire (Swimsuit) scenes unlocked.',
          ko: '클레어(수영복) 장면 잠금 해제',
          ja: 'クレア（水着）のシーンをロック解除。',
          zh: '克莱尔（泳装）的场景已解锁。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Share links for units and scenes.',
          ko: '유닛 및 장면 공유 링크 기능 추가',
          ja: 'ユニットとシーンの共有リンク。',
          zh: '单位和场景的分享链接。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Video recording in the scene viewer.',
          ko: '장면 뷰어 영상 녹화 기능 추가',
          ja: 'シーンビューアで動画録画。',
          zh: '场景查看器支持视频录制。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Units you own can be marked as collected.',
          ko: '보유한 유닛을 획득 표시할 수 있는 기능 추가',
          ja: '所持しているユニットを所持済みとしてマークできるように。',
          zh: '可将已拥有的单位标记为已收集。',
        },
      },
      {
        kind: 'feature',
        text: {
          en: 'Collected units feed the farm page, so their materials count towards what you still need.',
          ko: '보유 유닛 정보를 파밍 페이지와 연동하여 필요한 재료 계산에 반영',
          ja: '所持ユニットを周回ページに連動し、その素材を必要数の計算に反映。',
          zh: '已收集的单位会计入刷图页面，其材料计入你仍需的数量。',
        },
      },
    ],
  },
];

export const LATEST = RELEASES[0];

/** What the popup marks as seen, so a new release shows exactly once. */
export const latestKey = (): string => `changelog:${LATEST.date}`;
