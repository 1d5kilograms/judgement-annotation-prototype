const STORAGE_KEY = "argument-annotation-prototype-v1";

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const clone = (value) => JSON.parse(JSON.stringify(value));
const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const STAGES = [
  { id: "create", label: "创建任务", hint: "数据、指南与人员", icon: "clipboard-list" },
  { id: "proposition-annotate", label: "命题标注", hint: "先确定命题与标签", icon: "pen-line" },
  { id: "proposition-resolve", label: "命题裁定", hint: "确定最终命题集合", icon: "scale" },
  { id: "relation-annotate", label: "关系标注", hint: "基于最终命题建立关系", icon: "git-branch" },
  { id: "relation-resolve", label: "关系裁定", hint: "确定最终论证关系", icon: "badge-check" },
  { id: "export", label: "结果输出", hint: "数据、图示与记录", icon: "package-check" },
];

const ROLE_META = {
  admin: { name: "项目管理员" },
  teacher: { name: "教师" },
  annotator: { name: "标注员" },
  adjudicator: { name: "裁定者" },
  student: { name: "学生" },
};

const DEFAULT_USERS = [
  { id: "u-admin", roles: ["admin"], name: "陈知行", avatar: "陈", color: "" },
  { id: "u-lin", roles: ["annotator"], name: "林澄", avatar: "林", color: "blue" },
  { id: "u-zhou", roles: ["annotator"], name: "周原", avatar: "周", color: "amber" },
  { id: "u-lu", roles: ["annotator"], name: "陆铭", avatar: "陆", color: "slate" },
  { id: "u-shen", roles: ["adjudicator"], name: "沈观澜", avatar: "沈", color: "purple" },
  { id: "u-teacher", roles: ["teacher"], name: "宋老师", avatar: "宋", color: "green" },
  { id: "u-student", roles: ["student"], name: "赵清", avatar: "赵", color: "blue" },
];

let USERS = clone(DEFAULT_USERS);

const RELATION_META = {
  S: { name: "支持", formula: "S(pi, pj)", description: "起点命题为终点命题成立提供理由", shape: "实心圆有向边" },
  A: { name: "反对", formula: "A(po, pc)", description: "起点命题为终点命题不成立提供理由", shape: "空心圆有向边" },
  J: { name: "组合", formula: "J(p1,...,pn)", description: "多个命题缺一不可的合取结构", shape: "带 + 圆节点无向连线" },
  M: { name: "匹配", formula: "M(ps, pg)", description: "个别判断与一般判断的对应", shape: "带 + 圆节点有向边" },
  I: { name: "同一", formula: "I(p1,...,pn)", description: "多个命题表达同一判断内容", shape: "矩形框内以 / 分隔" },
};

const DOC_1_TEXT =
  "本院认为，原告已依约向被告提供劳务。被告尚欠原告劳务报酬11000元，双方对欠付金额没有异议。" +
  "依法成立的合同，对当事人具有法律约束力。当事人一方未支付报酬的，对方可以请求其支付。" +
  "本案中，原告完成约定工作后，被告出具结算单确认欠付数额。结合双方实际履行情况，双方之间已形成事实上的劳务合同关系。" +
  "被告未按结算单约定支付报酬，已经构成违约。据此，被告应向原告支付该11000元。原告的该项诉讼请求具有事实和法律依据，本院予以支持。";

const DOC_2_TEXT =
  "本院经审理认为，劳动者向用人单位提供劳动，用人单位应当依法支付相应劳动报酬。" +
  "李某提交的考勤记录、工资转账凭证及微信聊天记录能够相互印证，可以证明其自2024年3月起持续为某公司提供劳动。" +
  "公司主张双方系合作关系，但未能提供书面合作协议，亦无法说明利润分配及经营风险承担方式，本院对该主张不予采信。" +
  "双方虽未签订书面劳动合同，但已经形成事实劳动关系。公司拖欠李某2024年5月至7月工资共计18600元。" +
  "据此，公司应当向李某支付所欠工资。";

function findText(source, target, occurrence = 1) {
  let index = -1;
  let cursor = 0;
  for (let i = 0; i < occurrence; i += 1) {
    index = source.indexOf(target, cursor);
    cursor = index + target.length;
  }
  return { start: index, end: index + target.length, text: target };
}

function makeProp(id, source, text, primary = "", secondary = "", occurrence = 1) {
  const range = findText(source, text, occurrence);
  return { id, ...range, primary, secondary, status: primary ? "labeled" : "pending" };
}

function createDefaultState() {
  const now = new Date().toISOString();
  const doc1Props = [
    makeProp("d1-lin-p1", DOC_1_TEXT, "原告已依约向被告提供劳务", "SF"),
    makeProp("d1-lin-p2", DOC_1_TEXT, "被告尚欠原告劳务报酬11000元", "SF"),
    makeProp("d1-lin-p3", DOC_1_TEXT, "依法成立的合同，对当事人具有法律约束力", "GM", "GM-L"),
    makeProp("d1-lin-p4", DOC_1_TEXT, "当事人一方未支付报酬的，对方可以请求其支付", "GM", "GM-L"),
    makeProp("d1-lin-p5", DOC_1_TEXT, "被告应向原告支付该11000元", "SM"),
    makeProp("d1-lin-p6", DOC_1_TEXT, "双方之间已形成事实上的劳务合同关系", "SF"),
  ];
  const doc1ZhouProps = clone(doc1Props).map((prop) => ({
    ...prop,
    id: prop.id.replace("lin", "zhou"),
  }));
  doc1ZhouProps[5].primary = "SM";
  doc1ZhouProps[5].secondary = "";

  const doc2LinProps = [
    makeProp("d2-lin-p1", DOC_2_TEXT, "李某提交的考勤记录、工资转账凭证及微信聊天记录能够相互印证", "SF"),
    makeProp("d2-lin-p2", DOC_2_TEXT, "其自2024年3月起持续为某公司提供劳动", "SF"),
    makeProp("d2-lin-p3", DOC_2_TEXT, "公司主张双方系合作关系", "SF"),
    makeProp("d2-lin-p4", DOC_2_TEXT, "双方虽未签订书面劳动合同，但已经形成事实劳动关系", "SM"),
    makeProp("d2-lin-p5", DOC_2_TEXT, "公司应当向李某支付所欠工资", "SM"),
  ];
  const doc2ZhouProps = clone(doc2LinProps).map((prop) => ({
    ...prop,
    id: prop.id.replace("lin", "zhou"),
  }));
  const teachingStandardAnswer = {
    id: "standard-default",
    docId: "doc-1",
    userId: "u-teacher",
    submitted: true,
    submittedAt: "2026-10-06T09:42:00",
    propositions: clone(doc1Props),
    relations: [
      { id: "std-rel-1", type: "S", sourceIds: ["d1-lin-p1"], targetId: "d1-lin-p2", reason: "履行事实支持欠款事实。" },
      { id: "std-rel-2", type: "M", sourceIds: ["d1-lin-p6"], targetId: "d1-lin-p3", reason: "个案事实与规范依据匹配。" },
      { id: "std-rel-3", type: "S", sourceIds: ["d1-lin-p3", "d1-lin-p4"], targetId: "d1-lin-p5", reason: "规范依据共同支持裁判结论。" },
    ],
    nodePositions: {},
  };

  return {
    schemaVersion: 1,
    users: clone(DEFAULT_USERS),
    task: {
      id: "task-2026-a",
      name: "劳务合同纠纷研究",
      batch: "2026-A",
      stage: "create",
      status: "draft",
      adjudicatorId: "u-shen",
      publishedAt: null,
      lockedAt: null,
    },
    guide: {
      id: "guide-v1.2",
      version: "v1.2",
      source: "法律论证标注指南_2026春.docx",
      importedAt: "2026-04-14",
      locked: false,
      primaries: [
        { id: "SF", name: "个别事实判断", description: "案件中的具体事实，是规范适用的前提条件" },
        { id: "GF", name: "一般事实判断", description: "经验法则、行业知识、科学规律及社会常识" },
        { id: "SM", name: "个别规范判断", description: "法院对本案作出的规范性评价" },
        { id: "GM", name: "一般规范判断", description: "法律条文、合同及交易习惯等规范依据" },
      ],
      secondaries: [
        { id: "GM-L", parentId: "GM", name: "法律条文", description: "直接来源于成文法规范" },
        { id: "GM-I", parentId: "GM", name: "法律解释", description: "对条文含义与适用范围的解释" },
        { id: "GM-C", parentId: "GM", name: "合同及合同解释", description: "合同条款或规范性解释" },
        { id: "GM-U", parentId: "GM", name: "习惯与行业惯例", description: "社会及交易通行规则" },
        { id: "GM-M", parentId: "GM", name: "道德与价值观念", description: "公序良俗与基本原则" },
        { id: "GM-O", parentId: "GM", name: "其他规范判断", description: "无法归入上述类型者" },
      ],
    },
    documents: [
      {
        id: "doc-1",
        name: "王某诉某劳务公司劳务合同纠纷案",
        caseType: "参考案例",
        type: "PDF",
        fileName: "王某诉某劳务公司劳务合同纠纷案.pdf",
        pageCount: 8,
        sourceText: DOC_1_TEXT,
        reasonStart: 0,
        reasonEnd: DOC_1_TEXT.length,
        extraction: "ready",
        assignments: ["u-lin", "u-zhou"],
      },
      {
        id: "doc-2",
        name: "李某诉某公司追索劳动报酬案",
        caseType: "普通案例",
        type: "DOCX",
        fileName: "李某诉某公司追索劳动报酬案.docx",
        pageCount: 6,
        sourceText: DOC_2_TEXT,
        reasonStart: 0,
        reasonEnd: DOC_2_TEXT.length,
        extraction: "corrected",
        assignments: ["u-lin", "u-zhou"],
      },
    ],
    annotations: [
      {
        id: "ann-1-lin",
        docId: "doc-1",
        userId: "u-lin",
        submitted: false,
        propositionSubmitted: false,
        relationSubmitted: false,
        submittedAt: null,
        propositions: [],
        relations: [],
        nodePositions: {},
      },
      {
        id: "ann-1-zhou",
        docId: "doc-1",
        userId: "u-zhou",
        submitted: true,
        propositionSubmitted: true,
        relationSubmitted: false,
        submittedAt: "2026-10-06T10:15:00",
        propositions: doc1ZhouProps,
        relations: [
          { id: "rel-4", type: "S", sourceIds: ["d1-zhou-p1"], targetId: "d1-zhou-p2", reason: "履行与欠款具有事实关联。" },
          { id: "rel-5", type: "M", sourceIds: ["d1-zhou-p6"], targetId: "d1-zhou-p3", reason: "事实与规范对应。" },
        ],
        nodePositions: {},
      },
      {
        id: "ann-2-lin",
        docId: "doc-2",
        userId: "u-lin",
        submitted: false,
        propositionSubmitted: false,
        relationSubmitted: false,
        submittedAt: null,
        propositions: doc2LinProps,
        relations: [
          { id: "rel-6", type: "S", sourceIds: ["d2-lin-p1", "d2-lin-p2"], targetId: "d2-lin-p4", reason: "证据与履行事实支持劳动关系认定。" },
        ],
        nodePositions: {},
      },
      {
        id: "ann-2-zhou",
        docId: "doc-2",
        userId: "u-zhou",
        submitted: true,
        propositionSubmitted: true,
        relationSubmitted: false,
        submittedAt: "2026-10-06T14:20:00",
        propositions: doc2ZhouProps,
        relations: [
          { id: "rel-7", type: "S", sourceIds: ["d2-zhou-p1", "d2-zhou-p2"], targetId: "d2-zhou-p4", reason: "证据能够证明持续提供劳动。" },
        ],
        nodePositions: {},
      },
    ],
    resolutions: [],
    finalPropositions: {},
    finalVersions: {},
    exports: [],
    teaching: {
      exercises: [
        {
          id: "exercise-1",
          title: "劳务合同关系与裁判结论",
          docId: "doc-1",
          standardVersionId: "",
          standardAnswer: teachingStandardAnswer,
          note: "命题 6 描述双方履行后的状态，属于个别事实判断；规范依据与事实认定共同支持裁判结论。",
          published: true,
          studentSubmission: null,
          comparison: null,
        },
      ],
    },
    ui: {
      mode: "workflow",
      identity: "admin:u-admin",
      selectedDocId: "doc-1",
      selectedExerciseId: "exercise-1",
      selectedPropId: "",
      selectedRelationType: "S",
      relationSources: [],
      graphZoom: 1,
      sourceTab: "source",
      personnelExpanded: false,
      paneRatios: { left: 1.08, middle: 0.82, right: 1 },
    },
    meta: { createdAt: now, updatedAt: now, teachingUsersSeeded: true },
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.schemaVersion === 1) return normalizeState(parsed);
    }
  } catch (error) {
    console.warn("无法读取本地状态", error);
  }
  return normalizeState(createDefaultState());
}

function normalizeState(nextState) {
  nextState.users ||= clone(DEFAULT_USERS);
  nextState.meta ||= {};
  if (!nextState.meta.teachingUsersSeeded) {
    DEFAULT_USERS.forEach((defaultUser) => {
      if (!nextState.users.some((user) => user.id === defaultUser.id)) {
        nextState.users.push(clone(defaultUser));
      }
    });
    nextState.meta.teachingUsersSeeded = true;
  }
  nextState.users.forEach((user) => {
    if (!Array.isArray(user.roles)) user.roles = user.role ? [user.role] : [];
    user.roles = user.roles.filter((role) => ROLE_META[role]);
    delete user.role;
    delete user.roleName;
  });
  USERS = nextState.users;
  nextState.ui ||= {};
  if (!["workflow", "teaching"].includes(nextState.ui.mode)) nextState.ui.mode = "workflow";
  const identityExists = USERS.some(
    (user) =>
      user.roles.some((role) => `${role}:${user.id}` === nextState.ui.identity),
  );
  if (!identityExists) nextState.ui.identity = "admin:u-admin";
  const normalizedIdentity = getIdentity(nextState.ui.identity);
  if (["teacher", "student"].includes(normalizedIdentity.role)) nextState.ui.mode = "teaching";
  nextState.ui.selectedDocId ||= nextState.documents?.[0]?.id || "";
  nextState.ui.selectedExerciseId ||= nextState.teaching?.exercises?.[0]?.id || "";
  nextState.ui.selectedPropId ||= "";
  nextState.ui.selectedRelationType ||= "S";
  nextState.ui.relationSources ||= [];
  nextState.ui.graphZoom ||= 1;
  nextState.ui.sourceTab ||= "source";
  nextState.ui.personnelExpanded ??= false;
  nextState.ui.paneRatios ||= { left: 1.08, middle: 0.82, right: 1 };
  const stageMigration = {
    annotate: "proposition-annotate",
    resolve: "proposition-resolve",
  };
  nextState.task ||= {};
  nextState.task.stage = stageMigration[nextState.task.stage] || nextState.task.stage || "create";
  nextState.resolutions ||= [];
  nextState.resolutions.forEach((item) => {
    item.phase ||= item.kind === "relation" ? "relation" : "proposition";
  });
  nextState.finalVersions ||= {};
  nextState.finalPropositions ||= {};
  nextState.exports ||= [];
  nextState.teaching ||= { exercises: [] };
  nextState.teaching.exercises ||= [];
  (nextState.annotations || []).forEach((version) => {
    version.propositions ||= [];
    version.relations ||= [];
    version.nodePositions ||= {};
    version.propositionSubmitted ??= version.submitted || version.propositions.length > 0;
    version.relationSubmitted ??= false;
    version.propositionSubmittedAt ||= version.submittedAt || null;
    version.relationSubmittedAt ||= null;
    version.propositions
      .sort((a, b) => Number(a.start || 0) - Number(b.start || 0) || Number(a.end || 0) - Number(b.end || 0))
      .forEach((prop, index) => {
        prop.order = index + 1;
        prop.status ||= prop.primary ? "labeled" : "pending";
      });
  });
  Object.values(nextState.finalVersions).forEach((version) => {
    version.propositions ||= [];
    version.relations ||= [];
    version.nodePositions ||= {};
    version.propositions
      .sort((a, b) => Number(a.start || 0) - Number(b.start || 0))
      .forEach((prop, index) => {
        prop.order = index + 1;
      });
  });
  (nextState.teaching?.exercises || []).forEach((exercise) => {
    if (!exercise.standardAnswer && exercise.standardVersionId) {
      const source = nextState.annotations.find(
        (version) => version.id === exercise.standardVersionId,
      );
      if (source) {
        exercise.standardAnswer = {
          ...clone(source),
          id: uid("standard"),
          submitted: true,
        };
      }
    }
    normalizeVersionOrders(exercise.standardAnswer);
    normalizeVersionOrders(exercise.studentSubmission);
  });
  return nextState;
}

function normalizeVersionOrders(version) {
  if (!version || !Array.isArray(version.propositions)) return false;
  let changed = false;
  version.propositions
    .sort((a, b) => Number(a.start || 0) - Number(b.start || 0) || Number(a.end || 0) - Number(b.end || 0))
    .forEach((prop, index) => {
      if (prop.order !== index + 1) {
        prop.order = index + 1;
        changed = true;
      }
      if (!prop.status) {
        prop.status = prop.primary ? "labeled" : "pending";
        changed = true;
      }
    });
  return changed;
}

function ensureAnnotationOrders() {
  let changed = false;
  (state.annotations || []).forEach((version) => {
    changed = normalizeVersionOrders(version) || changed;
  });
  Object.values(state.finalVersions || {}).forEach((version) => {
    changed = normalizeVersionOrders(version) || changed;
  });
  (state.teaching?.exercises || []).forEach((exercise) => {
    changed = normalizeVersionOrders(exercise.standardAnswer) || changed;
    changed = normalizeVersionOrders(exercise.studentSubmission) || changed;
  });
  return changed;
}

let state = loadState();
let runtime = {
  modal: null,
  modalData: null,
  guideDraft: null,
  upload: null,
  selection: null,
  history: {},
  redo: {},
  resolutionDrafts: {},
  linkDrag: null,
  paneResize: null,
  graphResizeObserver: null,
  comparisonOpen: false,
};

function saveState() {
  state.meta.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetState() {
  if (!window.confirm("确认重置全部演示数据并回到任务创建阶段？")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = createDefaultState();
  USERS = state.users;
  runtime = {
    modal: null,
    modalData: null,
    guideDraft: null,
    upload: null,
    selection: null,
    history: {},
    redo: {},
    resolutionDrafts: {},
    linkDrag: null,
    paneResize: null,
    graphResizeObserver: null,
    comparisonOpen: false,
  };
  closeModal(false);
  render();
  showToast("演示已重置", "任务、标注和教学数据已恢复到初始状态。");
}

function getIdentity(identity = state.ui.identity) {
  const [role, userId] = identity.split(":");
  const user = getUser(userId);
  const resolvedRole = user.roles.includes(role) ? role : user.roles[0] || "admin";
  return { ...user, role: resolvedRole, roleName: ROLE_META[resolvedRole]?.name || resolvedRole };
}

function getUser(userId) {
  return USERS.find((user) => user.id === userId) || {
    id: userId,
    roles: ["annotator"],
    name: userId,
    avatar: "?",
    color: "slate",
  };
}

function usersForRole(role) {
  return USERS.filter((user) => user.roles.includes(role));
}

function roleNames(user) {
  return user.roles.map((role) => ROLE_META[role]?.name || role);
}

function stageIndex(stage = state.task.stage) {
  return STAGES.findIndex((item) => item.id === stage);
}

function tagClass(code = "") {
  if (code === "GF") return "blue";
  if (code === "SM") return "amber";
  if (code === "GM" || code.startsWith("GM-")) return "purple";
  return "green";
}

function propTag(prop) {
  if (!prop.primary) return "待标注";
  return prop.secondary || prop.primary;
}

function propTagName(prop) {
  if (!prop.primary) return "待标注";
  const primary = state.guide.primaries.find((item) => item.id === prop.primary);
  if (prop.secondary) {
    const secondary = state.guide.secondaries.find((item) => item.id === prop.secondary);
    return secondary?.name || prop.secondary;
  }
  return primary?.name || prop.primary;
}

function formatTime(value) {
  if (!value) return "尚未提交";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function getDoc(docId = state.ui.selectedDocId) {
  return state.documents.find((doc) => doc.id === docId);
}

function getAnnotation(docId, userId, create = false) {
  let version = state.annotations.find((item) => item.docId === docId && item.userId === userId);
  if (!version && create) {
    version = {
      id: uid("ann"),
      docId,
      userId,
      submitted: false,
      submittedAt: null,
      propositions: [],
      relations: [],
      nodePositions: {},
    };
    state.annotations.push(version);
  }
  return version;
}

function submittedVersions(docId) {
  return state.annotations.filter((item) => item.docId === docId && item.submitted);
}

function submittedPropositionVersions(docId) {
  return state.annotations.filter(
    (item) => item.docId === docId && item.propositionSubmitted && item.propositions.length > 0,
  );
}

function submittedRelationVersions(docId) {
  return state.annotations.filter(
    (item) => item.docId === docId && item.relationSubmitted,
  );
}

function propositionAnnotationsReady() {
  return state.documents.every((doc) =>
    doc.assignments.every((userId) => {
      const version = getAnnotation(doc.id, userId, false);
      return version?.propositionSubmitted && annotationReady(version);
    }),
  );
}

function relationAnnotationsReady() {
  return state.documents.every((doc) =>
    doc.assignments.every((userId) => {
      const version = getAnnotation(doc.id, userId, false);
      return version?.relationSubmitted;
    }),
  );
}

function activeExercise() {
  return state.teaching.exercises.find((item) => item.id === state.ui.selectedExerciseId);
}

function annotationContext() {
  const identity = getIdentity();
  if (state.ui.mode === "teaching" && identity.role === "student") {
    const exercise = activeExercise();
    if (!exercise) return null;
    if (!exercise.studentSubmission) {
      exercise.studentSubmission = {
        id: uid("student"),
        docId: exercise.docId,
        userId: identity.id,
        submitted: false,
        submittedAt: null,
        propositions: [],
        relations: [],
        nodePositions: {},
      };
      saveState();
    }
    return { doc: getDoc(exercise.docId), version: exercise.studentSubmission, exercise, isStudent: true };
  }
  if (state.ui.mode === "teaching" && ["teacher", "admin"].includes(identity.role)) {
    const exercise = activeExercise();
    if (!exercise) return null;
    if (!exercise.standardAnswer) {
      const source = state.annotations.find((version) => version.id === exercise.standardVersionId);
      exercise.standardAnswer = source
        ? {
            ...clone(source),
            id: uid("standard"),
            userId: identity.id,
            submitted: false,
            submittedAt: null,
          }
        : {
            id: uid("standard"),
            docId: exercise.docId,
            userId: identity.id,
            submitted: false,
            submittedAt: null,
            propositions: [],
            relations: [],
            nodePositions: {},
          };
      exercise.standardVersionId = "";
      saveState();
    }
    return {
      doc: getDoc(exercise.docId),
      version: exercise.standardAnswer,
      exercise,
      isStudent: false,
      isTeacherStandard: true,
    };
  }
  const doc = getDoc();
  if (!doc || identity.role !== "annotator") return null;
  return { doc, version: getAnnotation(doc.id, identity.id, true), isStudent: false, isTeacherStandard: false };
}

function getExerciseStandard(exercise) {
  if (exercise.standardAnswer?.submitted || exercise.standardAnswer?.propositions?.length) {
    return exercise.standardAnswer;
  }
  return state.annotations.find((version) => version.id === exercise.standardVersionId) || null;
}

function pushHistory(version) {
  if (!runtime.history[version.id]) runtime.history[version.id] = [];
  runtime.history[version.id].push(clone(version));
  if (runtime.history[version.id].length > 30) runtime.history[version.id].shift();
  runtime.redo[version.id] = [];
}

function replaceVersion(target, snapshot) {
  Object.keys(target).forEach((key) => delete target[key]);
  Object.assign(target, clone(snapshot));
}

function undo() {
  const context = annotationContext();
  if (!context) return;
  const history = runtime.history[context.version.id] || [];
  if (!history.length) {
    showToast("没有可撤销操作", "当前文档尚未产生可撤销的标注操作。", "warning");
    return;
  }
  runtime.redo[context.version.id] ||= [];
  runtime.redo[context.version.id].push(clone(context.version));
  replaceVersion(context.version, history.pop());
  saveState();
  render();
}

function redo() {
  const context = annotationContext();
  if (!context) return;
  const redoStack = runtime.redo[context.version.id] || [];
  if (!redoStack.length) {
    showToast("没有可重做操作", "当前没有已撤销的操作。", "warning");
    return;
  }
  runtime.history[context.version.id] ||= [];
  runtime.history[context.version.id].push(clone(context.version));
  replaceVersion(context.version, redoStack.pop());
  saveState();
  render();
}

function renumber(version) {
  version.propositions
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .forEach((prop, index) => {
      prop.order = index + 1;
    });
}

function icon(name, size = 16) {
  return `<i data-lucide="${name}" style="width:${size}px;height:${size}px"></i>`;
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
  }
}

function showToast(title, message, type = "success") {
  const region = $("#toast-region");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const iconName = type === "error" ? "circle-x" : type === "warning" ? "triangle-alert" : "circle-check";
  toast.innerHTML = `
    <span>${icon(iconName, 14)}</span>
    <span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(message)}</small></span>
  `;
  region.appendChild(toast);
  refreshIcons();
  window.setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(5px)";
    toast.style.transition = "180ms ease";
    window.setTimeout(() => toast.remove(), 200);
  }, 3200);
}

function render() {
  if (ensureAnnotationOrders()) saveState();
  const identity = getIdentity();
  const app = $("#app");
  app.innerHTML = `
    ${renderTopbar(identity)}
    ${state.ui.mode === "workflow" ? renderWorkflow(identity) : ""}
    <main>${state.ui.mode === "workflow" ? renderWorkflowStage(identity) : renderTeaching(identity)}</main>
  `;
  refreshIcons();
  runtime.graphResizeObserver?.disconnect();
  const graphCanvas = $("[data-graph-canvas]");
  if (graphCanvas) {
    window.requestAnimationFrame(() => window.requestAnimationFrame(updateGraphEdges));
    if (window.ResizeObserver) {
      runtime.graphResizeObserver = new ResizeObserver(() => updateGraphEdges());
      runtime.graphResizeObserver.observe(graphCanvas);
    }
  }
}

function renderTopbar(identity) {
  const options = ["admin", "teacher", "annotator", "adjudicator", "student"]
    .map((role) => {
      const users = usersForRole(role);
      const label = ROLE_META[role]?.name || role;
      return `<optgroup label="${label}">${users
        .map(
          (user) =>
            `<option value="${role}:${user.id}" ${state.ui.identity === `${role}:${user.id}` ? "selected" : ""}>${user.name} · ${label}</option>`,
        )
        .join("")}</optgroup>`;
    })
    .join("");
  const workflowDisabled = ["teacher", "student"].includes(identity.role);
  const teachingDisabled = !["admin", "teacher", "student"].includes(identity.role);
  return `
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">${icon("scale", 21)}</span>
        <span class="brand-copy"><strong>论证标记台</strong><small>Argumentation Workspace</small></span>
      </div>
      <nav class="mode-switch" aria-label="工作模式">
        <button type="button" data-action="set-mode" data-mode="workflow" class="${state.ui.mode === "workflow" ? "is-active" : ""}" ${workflowDisabled ? "disabled" : ""}>
          ${icon("workflow", 15)}<span>标注流程</span>
        </button>
        <button type="button" data-action="set-mode" data-mode="teaching" class="${state.ui.mode === "teaching" ? "is-active" : ""}" ${teachingDisabled ? "disabled" : ""}>
          ${icon("graduation-cap", 15)}<span>教学练习</span>
        </button>
      </nav>
      <div class="topbar-spacer"></div>
      <div class="save-state"><span class="status-dot"></span>本地已保存</div>
      <button class="icon-button" type="button" data-action="reset" aria-label="重置演示">${icon("rotate-ccw")}</button>
      <label class="identity-picker">
        <span class="avatar ${identity.color}">${identity.avatar}</span>
        <span class="identity-copy"><small>当前演示身份</small><strong>${identity.name} · ${identity.roleName}</strong></span>
        <select data-input="identity" aria-label="切换演示身份">${options}</select>
      </label>
    </header>
  `;
}

function renderWorkflow(identity) {
  const current = stageIndex();
  const steps = STAGES.map((stage, index) => {
    const active = state.task.stage === stage.id;
    const done = index < current;
    const roleReady =
      (stage.id === "create" && identity.role === "admin") ||
      (stage.id === "proposition-annotate" && identity.role === "annotator") ||
      (stage.id === "proposition-resolve" && identity.role === "adjudicator") ||
      (stage.id === "relation-annotate" && identity.role === "annotator") ||
      (stage.id === "relation-resolve" && identity.role === "adjudicator") ||
      (stage.id === "export" && ["admin", "annotator", "adjudicator"].includes(identity.role));
    const enabled = active && roleReady;
    let status = "未开始";
    if (done) status = "已完成";
    else if (active) status = roleReady ? "进行中" : "权限受限";
    return `
      <button class="workflow-step ${active ? "is-active" : ""} ${done ? "is-done" : ""}" type="button" ${enabled ? "" : "disabled"}>
        <span class="step-index">${String(index + 1).padStart(2, "0")}</span>
        <span class="step-copy"><strong>${stage.label}</strong><small>${stage.hint}</small></span>
        <span class="step-state">${status}</span>
      </button>
    `;
  });
  return `<section class="workflow-shell"><nav class="workflow" aria-label="标注流程">${steps.join("")}</nav></section>`;
}

function renderWorkflowStage(identity) {
  const stage = state.task.stage;
  if (stage === "create") {
    return identity.role === "admin" ? renderCreateStage() : renderPermission("创建任务仅对管理员开放。", "切换到陈知行继续配置任务。");
  }
  if (stage === "proposition-annotate") {
    return identity.role === "annotator" ? renderAnnotationStage("propositions") : renderPermission("命题标注由被分配的标注员执行。", "切换为林澄或周原查看自己的工作台。");
  }
  if (stage === "proposition-resolve") {
    return identity.role === "adjudicator" ? renderResolveStage("proposition") : renderPermission("命题裁定仅对裁定者开放。", "切换为沈观澜确定最终命题集合。");
  }
  if (stage === "relation-annotate") {
    return identity.role === "annotator" ? renderAnnotationStage("relations") : renderPermission("关系标注由被分配的标注员执行。", "切换为林澄或周原建立最终关系。");
  }
  if (stage === "relation-resolve") {
    return identity.role === "adjudicator" ? renderResolveStage("relation") : renderPermission("关系裁定仅对裁定者开放。", "切换为沈观澜确定最终关系版本。");
  }
  return renderExportStage(identity);
}

function renderPermission(title, detail) {
  return `
    <section class="page">
      <div class="panel empty-state">
        <div>${icon("shield-alert", 30)}<h2>${title}</h2><p class="muted">${detail}</p></div>
      </div>
    </section>
  `;
}

function renderCreateStage() {
  const assignedCount = USERS.length;
  const guideReady = state.guide.primaries.length >= 4 && state.guide.secondaries.length >= 1;
  const staffReady = state.documents.every((doc) => doc.assignments.length) && Boolean(state.task.adjudicatorId);
  const docsReady = state.documents.length > 0;
  const readiness = [docsReady, guideReady, staffReady].filter(Boolean).length;
  const visibleUsers = state.ui.personnelExpanded ? USERS : USERS.slice(0, 4);
  return `
    <section class="page">
      <div class="page-header">
        <div>
          <div class="eyebrow">阶段 01 · 任务初始化</div>
          <h1>创建标注任务</h1>
          <p>配置裁判文书、指南版本、独立标注人员与裁定者。</p>
        </div>
        <div class="page-actions">
          <button class="button button-secondary" type="button" data-action="open-guide">${icon("book-open-check")}标签指南</button>
          <button class="button button-primary" type="button" data-action="publish-task">${icon("send")}发布任务</button>
        </div>
      </div>

      <div class="metric-strip">
        ${renderMetric("files", "待标注文档", state.documents.length, `${state.documents.reduce((sum, doc) => sum + doc.assignments.length, 0)} 个标注版本`, "")}
        ${renderMetric("tags", "标签方案", state.guide.version, `${state.guide.primaries.length} 个一级标签`, "blue")}
        ${renderMetric("users", "任务人员", assignedCount, "同一人可承担多个身份", "amber")}
        ${renderMetric("gavel", "主裁定者", getUser(state.task.adjudicatorId).name, "负责人工比对与定稿", "slate")}
      </div>

      <div class="layout-main">
        <section class="panel">
          <div class="panel-header">
            <div><h2>待标注文档</h2><p>PDF、Word 与纯文本上传采用前端交互模拟，可粘贴真实测试文本。</p></div>
            <div class="panel-actions">
              <button class="button button-secondary" type="button" data-action="open-upload">${icon("upload")}上传文档</button>
            </div>
          </div>
          <div class="search-line">
            <label class="search">${icon("search")}<input type="search" data-input="document-search" placeholder="搜索文书名称、案由或文件名" /></label>
            <select class="input" data-input="case-filter" style="width:150px">
              <option value="all">全部案例类型</option>
              <option value="指导性案例">指导性案例</option>
              <option value="参考案例">参考案例</option>
              <option value="普通案例">普通案例</option>
            </select>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>文书名称</th><th>案例类型</th><th>裁判理由</th><th>标注进度</th><th>分配</th><th>操作</th></tr></thead>
              <tbody>${state.documents.map(renderDocumentRow).join("")}</tbody>
            </table>
          </div>
        </section>

        <aside class="side-stack">
          <section class="panel">
            <div class="panel-header compact">
              <div><h2>标签指南</h2><p>发布后锁定，导出时记录版本。</p></div>
              <button class="icon-button bordered" type="button" data-action="open-guide" aria-label="编辑标签指南">${icon("pencil")}</button>
            </div>
            <div class="tag-pill-row">
              ${state.guide.primaries.map((tag) => `<span class="tag ${tagClass(tag.id)}">${tag.id} ${escapeHtml(tag.name)}</span>`).join("")}
            </div>
            <div class="guide-list">
              <div class="guide-row"><span class="guide-copy"><strong>${state.guide.version}</strong><small>来源：${escapeHtml(state.guide.source)}</small></span><span class="tag ${state.guide.locked ? "green" : "amber"}">${state.guide.locked ? "已锁定" : "待确认"}</span></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header compact">
              <div><h2>人员与职责</h2><p>同一人可同时承担多个身份。</p></div>
              <button class="icon-button bordered" type="button" data-action="open-personnel" aria-label="添加人员">${icon("user-plus")}</button>
            </div>
            <div class="assignment-list">
              ${visibleUsers
                .map((user) => {
                  const count = state.documents.filter((doc) => doc.assignments.includes(user.id)).length;
                  const taskSummary = user.roles.includes("adjudicator") && state.task.adjudicatorId === user.id
                    ? `主裁定者 · ${count} 份标注`
                    : `${count} 份标注任务`;
                  return `<button class="assignment-row" type="button" data-action="open-personnel" data-user-id="${user.id}" style="width:100%;border:0;border-bottom:1px solid var(--line);background:transparent;text-align:left"><span class="avatar small ${user.color}">${user.avatar}</span><span class="assignment-copy"><strong>${escapeHtml(user.name)}</strong><small>${roleNames(user).join(" / ")} · ${taskSummary}</small></span>${icon("chevron-right", 14)}</button>`;
                })
                .join("")}
            </div>
            ${
              USERS.length > 4
                ? `<button class="text-button personnel-toggle" type="button" data-action="toggle-personnel-list">
                    ${icon(state.ui.personnelExpanded ? "chevron-up" : "chevron-down")}
                    ${state.ui.personnelExpanded ? "收起人员列表" : `展开全部人员（还有 ${USERS.length - 4} 人）`}
                  </button>`
                : ""
            }
          </section>
          <section class="panel">
            <div class="panel-header compact"><div><h2>发布条件</h2><p>${readiness} / 3 项已满足</p></div></div>
            <ul class="check-list">
              ${renderCheck("至少一份文书", docsReady)}
              ${renderCheck("指南包含标签定义", guideReady)}
              ${renderCheck("所有文书已分配并指定裁定者", staffReady)}
            </ul>
            <div class="panel-body"><button class="button button-primary full" type="button" data-action="publish-task">${icon("send")}发布并进入标注</button></div>
          </section>
        </aside>
      </div>
    </section>
  `;
}

function renderMetric(iconName, label, value, detail, tone) {
  return `<div class="metric"><span class="metric-icon ${tone}">${icon(iconName, 18)}</span><span class="metric-copy"><small>${label}</small><strong>${escapeHtml(String(value))}</strong><em>${escapeHtml(detail)}</em></span></div>`;
}

function renderCheck(label, ready) {
  return `<li class="${ready ? "done" : ""}">${icon(ready ? "circle-check" : "circle")}${label}</li>`;
}

function renderDocumentRow(doc) {
  const versions = state.annotations.filter((item) => item.docId === doc.id);
  const submitted = versions.filter((item) => item.propositionSubmitted).length;
  const total = Math.max(doc.assignments.length, 1);
  return `
    <tr data-document-row data-type="${escapeHtml(doc.caseType)}" data-search="${escapeHtml(`${doc.name} ${doc.caseType} ${doc.fileName}`.toLowerCase())}">
      <td><div class="document-cell"><span class="file-badge ${doc.type.toLowerCase()}">${doc.type}</span><span class="document-copy"><strong>${escapeHtml(doc.name)}</strong><small>${escapeHtml(doc.fileName)} · ${doc.pageCount} 页</small></span></div></td>
      <td><span class="tag ${doc.caseType === "参考案例" ? "blue" : doc.caseType === "指导性案例" ? "green" : ""}">${doc.caseType}</span></td>
      <td><span class="tag ${doc.extraction === "ready" ? "green" : "amber"}">${doc.extraction === "ready" ? "已提取" : "已人工校正"}</span></td>
      <td><div class="progress"><div class="progress-track"><i style="width:${(submitted / total) * 100}%"></i></div><span>${submitted} / ${total}</span></div></td>
      <td><div class="tag-pill-row" style="padding:0">${doc.assignments.map((id) => `<span class="avatar small ${getUser(id).color}" title="${getUser(id).name}">${getUser(id).avatar}</span>`).join("") || '<span class="muted">未分配</span>'}</div></td>
      <td>
        <div class="panel-actions" style="margin:0">
          <button class="text-button" type="button" data-action="open-assignment" data-doc-id="${doc.id}">分配</button>
          <button class="text-button" type="button" data-action="open-document" data-doc-id="${doc.id}">编辑</button>
        </div>
      </td>
    </tr>
  `;
}

function renderAnnotationStage(phase = "propositions") {
  const identity = getIdentity();
  const assignedDocs = state.documents.filter((doc) => doc.assignments.includes(identity.id));
  if (!assignedDocs.length) return renderPermission("当前没有分配给你的文书。", "请联系管理员完成人员分配。");
  if (!assignedDocs.some((doc) => doc.id === state.ui.selectedDocId)) {
    state.ui.selectedDocId = assignedDocs[0].id;
  }
  const context = annotationContext();
  if (!context) return renderPermission("当前没有可编辑的标注版本。", "请切换标注员或重置演示数据。");
  return renderAnnotationWorkspace(context, false, phase);
}

function renderAnnotationWorkspace(context, readOnly, phase = "full") {
  const { doc, version, isStudent, exercise, isTeacherStandard = false } = context;
  const identity = getIdentity();
  const teachingMode = isStudent || isTeacherStandard;
  const selected = version.propositions.find((prop) => prop.id === state.ui.selectedPropId) || version.propositions[0] || null;
  const allComplete = teachingMode
    ? false
    : phase === "relations"
      ? relationAnnotationsReady()
      : propositionAnnotationsReady();
  const assignedDocs = state.documents.filter((item) => item.assignments.includes(identity.id));
  const sourceTab = state.ui.sourceTab || "source";
  const submitAction = isStudent
    ? "submit-student"
    : isTeacherStandard
      ? "submit-teacher-standard"
      : phase === "relations"
        ? "submit-relations"
        : "submit-propositions";
  const submitLabel = isStudent
    ? "提交对照"
    : isTeacherStandard
      ? "保存标准答案"
      : phase === "relations"
        ? "提交关系"
        : "提交命题";
  const teachingLabel = isStudent ? "学生独立标注 · 本地临时副本" : "教师标准答案 · 编辑后发布给学生";
  const paneRatios = state.ui.paneRatios || { left: 1.08, middle: 0.82, right: 1 };
  const paneStyle = `--pane-left:${paneRatios.left}fr;--pane-middle:${paneRatios.middle}fr;--pane-right:${paneRatios.right}fr`;
  runtime.annotationPhase = teachingMode ? "full" : phase;
  return `
    <section class="annotation-page">
      <header class="annotation-head">
        <span class="tag ${version.submitted ? "green" : "amber"}">${version.submitted ? "已提交" : "草稿"}</span>
        <div class="annotation-title">
          <strong>${teachingMode ? escapeHtml(exercise.title) : escapeHtml(doc.name)}</strong>
          <small>${teachingMode ? `${teachingLabel} · ${version.propositions.length} 个命题 · ${version.relations.length} 条关系` : `${doc.caseType} · ${identity.name} · ${version.propositions.length} 个命题 · ${version.relations.length} 条关系`}</small>
        </div>
        <div class="annotation-actions">
          ${!teachingMode && assignedDocs.length > 1 ? `<select class="input" data-input="active-doc" style="width:220px">${assignedDocs.map((item) => `<option value="${item.id}" ${item.id === doc.id ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select>` : ""}
          <button class="icon-button bordered" type="button" data-action="undo" aria-label="撤销">${icon("undo-2")}</button>
          <button class="icon-button bordered" type="button" data-action="redo" aria-label="重做">${icon("redo-2")}</button>
          ${!readOnly ? `<button class="button button-secondary" type="button" data-action="save-draft">${icon("save")}保存草稿</button>` : ""}
          ${!readOnly ? `<button class="button button-primary" type="button" data-action="${submitAction}">${icon("check")}${submitLabel}</button>` : ""}
          ${!teachingMode && allComplete ? `<span class="tag green">全部标注已完成</span>` : ""}
        </div>
      </header>

      <div class="annotation-workspace" style="${paneStyle}">
        <section class="pane document-pane" data-pane="left">
          <div class="pane-head">
            <div class="pane-tabs">
              <button class="pane-tab ${sourceTab === "source" ? "is-active" : ""}" type="button" data-action="source-tab" data-tab="source">原文</button>
              <button class="pane-tab ${sourceTab === "claims" ? "is-active" : ""}" type="button" data-action="source-tab" data-tab="claims">命题列表<span>${version.propositions.length}</span></button>
            </div>
          </div>
          ${sourceTab === "source" ? renderSourceView(doc, version, selected) : renderClaimList(version, selected)}
        </section>

        <div class="pane-resizer" data-pane-resizer="left" role="separator" tabindex="0" aria-label="调整原文区宽度"></div>

        <section class="pane annotation-panel" data-pane="middle">
          ${selected ? renderAnnotationPanel(version, selected, phase) : renderEmptyClaimPanel()}
        </section>

        <div class="pane-resizer" data-pane-resizer="middle" role="separator" tabindex="0" aria-label="调整标注区宽度"></div>

        <section class="graph-pane" data-pane="right">
          ${renderGraph(phase === "propositions" ? { ...version, relations: [] } : version, phase)}
        </section>
      </div>
    </section>
  `;
}

function renderSourceView(doc, version, selected) {
  return `
    <div class="source-scroll">
      <div class="source-meta"><span>裁判理由正文</span><span>字符索引 ${doc.reasonStart} - ${doc.reasonEnd} · 共 ${doc.sourceText.length} 字</span></div>
      <div class="source-text" data-source-text>${renderMarkedSource(doc.sourceText, version.propositions, selected?.id)}</div>
    </div>
  `;
}

function renderMarkedSource(text, propositions, selectedId) {
  const sorted = clone(propositions).sort((a, b) => a.start - b.start || a.end - b.end);
  let cursor = 0;
  let html = "";
  sorted.forEach((prop) => {
    if (prop.start < cursor || prop.start < 0 || prop.end > text.length) return;
    html += escapeHtml(text.slice(cursor, prop.start));
    const color = prop.primary ? tagClass(prop.primary) : "pending";
    html += `<mark class="claim-mark ${color} ${prop.id === selectedId ? "is-selected" : ""}" data-action="select-prop" data-prop-id="${prop.id}" title="${escapeHtml(prop.text)}"><span class="claim-index">${prop.order}</span>${escapeHtml(text.slice(prop.start, prop.end))}</mark>`;
    cursor = prop.end;
  });
  html += escapeHtml(text.slice(cursor));
  return html || '<span class="muted">暂无正文。</span>';
}

function renderClaimList(version, selected) {
  if (!version.propositions.length) {
    return `<div class="empty-state"><div>${icon("scan-text", 28)}<strong>尚无命题</strong><p>在原文中选中连续文本即可创建命题。</p></div></div>`;
  }
  return `<div class="claim-list">${clone(version.propositions)
    .sort((a, b) => a.order - b.order)
    .map(
      (prop) => `
        <button class="claim-row ${selected?.id === prop.id ? "is-active" : ""}" type="button" data-action="select-prop" data-prop-id="${prop.id}">
          <span class="claim-number ${prop.primary ? tagClass(prop.primary) : "pending"}">${prop.order}</span>
          <span class="claim-row-copy"><strong>${escapeHtml(prop.text)}</strong><small>${prop.primary ? `${propTag(prop)} · ${escapeHtml(propTagName(prop))}` : "待标注"} · 字符 ${prop.start}-${prop.end}</small></span>
        </button>
      `,
    )
    .join("")}</div>`;
}

function renderEmptyClaimPanel() {
  return `
    <div class="empty-state">
      <div>${icon("mouse-pointer-2", 28)}<strong>选中原文创建命题</strong><p>创建后可以先分配序号，再补充标签。</p></div>
    </div>
  `;
}

function renderAnnotationPanel(version, prop, phase = "full") {
  const secondaries = state.guide.secondaries.filter((tag) => tag.parentId === prop.primary);
  const showLabels = phase !== "relations";
  const showRelations = phase !== "propositions";
  return `
    <div class="selected-claim">
      <span class="claim-number ${prop.primary ? tagClass(prop.primary) : "pending"}">${prop.order}</span>
      <span class="selected-claim-copy"><small>当前命题 · 字符 ${prop.start}-${prop.end}</small><strong>${escapeHtml(prop.text)}</strong></span>
    </div>
    ${showLabels ? `<section class="property">
      <div class="property-head"><span>一级标签</span><span>${prop.primary ? "已标注" : "待标注"}</span></div>
      <div class="label-options">
        <button class="label-option ${!prop.primary ? "is-selected" : ""}" type="button" data-action="set-label" data-primary="">
          <span class="code slate">--</span><span><strong>暂不标注</strong><small>先保留命题与序号</small></span>${icon("check")}
        </button>
        ${state.guide.primaries
          .map(
            (tag) => `
              <button class="label-option ${prop.primary === tag.id ? "is-selected" : ""}" type="button" data-action="set-label" data-primary="${tag.id}">
                <span class="code ${tagClass(tag.id)}">${tag.id}</span><span><strong>${escapeHtml(tag.name)}</strong><small>${escapeHtml(tag.description)}</small></span>${icon("check")}
              </button>
            `,
          )
          .join("")}
      </div>
    </section>` : ""}
    ${
      showLabels && prop.primary === "GM"
        ? `<section class="property"><div class="property-head"><span>二级标签</span><span>一般规范判断</span></div><div class="checkbox-grid">
            ${secondaries.map((tag) => `<label class="check-option"><input type="radio" name="secondary-tag" value="${tag.id}" data-input="secondary-tag" ${prop.secondary === tag.id ? "checked" : ""}/><span>${tag.id} · ${escapeHtml(tag.name)}</span></label>`).join("")}
          </div></section>`
        : ""
    }
    ${showLabels ? `<section class="property">
      <div class="property-head"><span>字符索引与范围</span><button class="text-button danger" type="button" data-action="delete-prop">删除命题</button></div>
      <div class="range-grid">
        <label><small>起点</small><input type="number" min="0" max="${getDoc(version.docId).sourceText.length}" value="${prop.start}" data-input="range-start"/></label>
        <span>至</span>
        <label><small>终点</small><input type="number" min="0" max="${getDoc(version.docId).sourceText.length}" value="${prop.end}" data-input="range-end"/></label>
      </div>
    </section>` : ""}
    ${showRelations ? `<section class="property">
      <div class="property-head"><span>建立关系</span><span>关系类型与起点、终点</span></div>
      <div class="relation-type-grid">
        ${Object.entries(RELATION_META)
          .map(
            ([id, meta]) =>
              `<button class="relation-type ${state.ui.selectedRelationType === id ? "is-selected" : ""}" type="button" data-action="set-relation-type" data-relation="${id}"><strong>${id}</strong><small>${meta.name}</small></button>`,
          )
          .join("")}
      </div>
      <div class="relation-builder">
        <div class="source-picker">
          ${version.propositions
            .map(
              (item) =>
                `<label><input type="checkbox" data-input="relation-source" value="${item.id}" ${state.ui.relationSources.includes(item.id) ? "checked" : ""}/>命题 ${item.order}</label>`,
            )
            .join("")}
        </div>
        ${["S", "A", "M"].includes(state.ui.selectedRelationType)
          ? `<select class="input" data-input="relation-target"><option value="">选择终点命题</option>${version.propositions
              .filter((item) => !state.ui.relationSources.includes(item.id))
              .map((item) => `<option value="${item.id}">命题 ${item.order} · ${escapeHtml(item.text.slice(0, 22))}</option>`)
              .join("")}</select>`
          : `<p class="muted" style="font-size:11px">${state.ui.selectedRelationType === "J" ? "组合关系" : "同一关系"}需选择至少两个命题，并生成一个关系结构。</p>`}
        <button class="button button-quiet full" type="button" data-action="add-relation">${icon("arrow-right-left")}添加 ${state.ui.selectedRelationType} 关系</button>
      </div>
    </section>` : ""}
    ${showRelations ? `<section class="property" style="padding:0">
      <div class="property-head" style="margin:0;padding:12px 14px;border-bottom:1px solid var(--line)"><span>已建立关系</span><span>${version.relations.length} 条</span></div>
      <div class="relation-list">
        ${
          version.relations.length
            ? version.relations
                .map((relation) => {
                  const meta = RELATION_META[relation.type];
                  return `<div class="relation-row"><span class="code ${relation.type === "S" ? "green" : relation.type === "A" ? "slate" : relation.type === "M" ? "amber" : "purple"}">${relation.type}</span><span><strong>${formatFormula(relation, version)}</strong><small>${escapeHtml(meta.description)}</small></span><button class="icon-button danger" type="button" data-action="delete-relation" data-relation-id="${relation.id}" aria-label="删除关系">${icon("x")}</button></div>`;
                })
                .join("")
            : '<div class="empty-state" style="min-height:90px">暂未建立关系</div>'
        }
      </div>
    </section>` : ""}
  `;
}

function renderGraph(version, phase = "full") {
  ensureNodePositions(version);
  const zoom = state.ui.graphZoom || 1;
  const propositionOnly = phase === "propositions";
  return `
    <div class="graph-toolbar">
      <span class="tag green">${version.propositions.length} 个节点</span>
      ${propositionOnly ? "" : `<span class="tag blue">${version.relations.length} 条关系</span>`}
      <span style="flex:1"></span>
      <button class="icon-button bordered" type="button" data-action="zoom-out" aria-label="缩小">${icon("minus")}</button>
      <span class="zoom">${Math.round(zoom * 100)}%</span>
      <button class="icon-button bordered" type="button" data-action="zoom-in" aria-label="放大">${icon("plus")}</button>
      <button class="icon-button bordered" type="button" data-action="fit-graph" aria-label="适应画布">${icon("maximize-2")}</button>
      <button class="icon-button bordered" type="button" data-action="auto-layout" aria-label="自动布局">${icon("layout-dashboard")}</button>
    </div>
    <div class="graph-canvas" data-graph-canvas>
      <svg class="graph-edges" aria-hidden="true">
        <defs>
          <marker id="arrow-green" markerWidth="${10 * zoom}" markerHeight="${10 * zoom}" refX="${8.5 * zoom}" refY="${5 * zoom}" orient="auto"><path d="M0,0 L${10 * zoom},${5 * zoom} L0,${10 * zoom} z" fill="#146e62"></path></marker>
          <marker id="arrow-slate" markerWidth="${10 * zoom}" markerHeight="${10 * zoom}" refX="${8.5 * zoom}" refY="${5 * zoom}" orient="auto"><path d="M0,0 L${10 * zoom},${5 * zoom} L0,${10 * zoom} z" fill="#51636c"></path></marker>
          <marker id="arrow-amber" markerWidth="${10 * zoom}" markerHeight="${10 * zoom}" refX="${8.5 * zoom}" refY="${5 * zoom}" orient="auto"><path d="M0,0 L${10 * zoom},${5 * zoom} L0,${10 * zoom} z" fill="#a55a0c"></path></marker>
        </defs>
        <g data-edge-layer></g>
      </svg>
      ${version.propositions
        .map((prop) => {
          const pos = version.nodePositions[prop.id] || { x: 50, y: 50 };
          return `<div class="graph-node ${prop.primary ? tagClass(prop.primary) : "pending"} ${state.ui.selectedPropId === prop.id ? "is-selected" : ""}" data-action="select-prop" data-prop-id="${prop.id}" data-node="${prop.id}" style="left:${pos.x}%;top:${pos.y}%;--zoom:${zoom}">
            <strong>${prop.order}</strong><small>${propTag(prop)}</small>
            ${propositionOnly ? "" : `<button class="node-link-handle" type="button" data-link-handle="${prop.id}" aria-label="拖动建立关系">+</button>`}
          </div>`;
        })
        .join("")}
      <div class="graph-hint">${propositionOnly ? "命题阶段仅显示命题节点；关系将在命题裁定后的关系标注阶段建立。" : "拖动节点可调整布局；按住节点右下角 + 可建立有向关系；组合和同一关系在右侧多选命题后创建。"}</div>
    </div>
  `;
}

function ensureNodePositions(version) {
  if (!version.nodePositions) version.nodePositions = {};
  const positions = [
    { x: 18, y: 28 },
    { x: 42, y: 20 },
    { x: 68, y: 28 },
    { x: 23, y: 72 },
    { x: 50, y: 70 },
    { x: 78, y: 72 },
    { x: 13, y: 50 },
    { x: 87, y: 50 },
  ];
  version.propositions.forEach((prop, index) => {
    if (!version.nodePositions[prop.id]) {
      const base = positions[index % positions.length];
      const round = Math.floor(index / positions.length);
      version.nodePositions[prop.id] = { x: Math.min(92, base.x + round * 4), y: Math.min(88, base.y + round * 5) };
    }
  });
}

function updateGraphEdges() {
  const canvas = $("[data-graph-canvas]");
  if (!canvas) return;
  const layer = $("[data-edge-layer]", canvas);
  const version = annotationContext()?.version;
  if (!layer || !version) return;
  const relationList = runtime.annotationPhase === "propositions" ? [] : version.relations;
  const canvasRect = canvas.getBoundingClientRect();
  if (!canvasRect.width || !canvasRect.height) return;
  const zoom = state.ui.graphZoom || 1;
  const center = (propId) => {
    const node = $(`[data-node="${propId}"]`, canvas);
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - canvasRect.left,
      y: rect.top + rect.height / 2 - canvasRect.top,
    };
  };
  const makeLine = (source, target, stroke, marker = "", dash = "") => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(source.x));
    line.setAttribute("y1", String(source.y));
    line.setAttribute("x2", String(target.x));
    line.setAttribute("y2", String(target.y));
    line.setAttribute("stroke", stroke);
    line.setAttribute("stroke-width", "1.5");
    line.setAttribute("stroke-linecap", "round");
    if (dash) line.setAttribute("stroke-dasharray", dash);
    if (marker) line.setAttribute("marker-end", `url(#${marker})`);
    layer.appendChild(line);
    return line;
  };
  const makeCircle = (point, radius, fill, stroke) => {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", String(point.x));
    circle.setAttribute("cy", String(point.y));
    circle.setAttribute("r", String(radius));
    circle.setAttribute("fill", fill);
    circle.setAttribute("stroke", stroke);
    circle.setAttribute("stroke-width", "1.5");
    layer.appendChild(circle);
  };
  const makeRect = (point, width, height, fill, stroke) => {
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", String(point.x - width / 2));
    rect.setAttribute("y", String(point.y - height / 2));
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", String(height));
    rect.setAttribute("rx", "4");
    rect.setAttribute("fill", fill);
    rect.setAttribute("stroke", stroke);
    rect.setAttribute("stroke-width", "1.5");
    layer.appendChild(rect);
  };
  const makeText = (point, text, fill, size = 10, weight = 700) => {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(point.x));
    label.setAttribute("y", String(point.y + size * 0.34));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", fill);
    label.setAttribute("font-size", String(size));
    label.setAttribute("font-weight", String(weight));
    label.setAttribute("font-family", "Microsoft YaHei, sans-serif");
    label.textContent = text;
    layer.appendChild(label);
  };
  const midpoint = (a, b, ratio = 0.5) => ({
    x: a.x + (b.x - a.x) * ratio,
    y: a.y + (b.y - a.y) * ratio,
  });
  const trimLine = (source, target, sourcePadding = 28, targetPadding = 30) => {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / length;
    const uy = dy / length;
    return {
      start: { x: source.x + ux * sourcePadding, y: source.y + uy * sourcePadding },
      end: { x: target.x - ux * targetPadding, y: target.y - uy * targetPadding },
    };
  };
  const pairKey = (ids) => [...ids].sort().join("|");
  const laneOffset = (index) =>
    (index === 0 ? 0 : Math.ceil(index / 2) * 32 * (index % 2 === 1 ? 1 : -1)) * zoom;
  const offsetPoint = (source, target, ratio, offset) => {
    const point = midpoint(source, target, ratio);
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    return {
      x: point.x + (-dy / length) * offset,
      y: point.y + (dx / length) * offset,
    };
  };
  const makeCurve = (source, target, stroke, marker = "", dash = "", offset = 0) => {
    const point = midpoint(source, target);
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const normal = { x: -dy / length, y: dx / length };
    const control = {
      x: point.x + normal.x * offset * 2,
      y: point.y + normal.y * offset * 2,
    };
    const middle = {
      x: point.x + normal.x * offset,
      y: point.y + normal.y * offset,
    };
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      Math.abs(offset) < 0.5
        ? `M ${source.x} ${source.y} L ${target.x} ${target.y}`
        : `M ${source.x} ${source.y} Q ${control.x} ${control.y} ${target.x} ${target.y}`,
    );
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", stroke);
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "round");
    if (dash) path.setAttribute("stroke-dasharray", dash);
    if (marker) path.setAttribute("marker-end", `url(#${marker})`);
    layer.appendChild(path);
    return middle;
  };
  const laneCursor = {};
  const relationLanes = new Map();
  relationList.forEach((relation) => {
    if (["S", "A", "M"].includes(relation.type)) {
      relation.sourceIds.forEach((sourceId) => {
        const key = pairKey([sourceId, relation.targetId]);
        const index = laneCursor[key] || 0;
        laneCursor[key] = index + 1;
        relationLanes.set(`${relation.id}:${sourceId}`, index);
      });
    } else {
      const key = pairKey(relation.sourceIds);
      const index = laneCursor[key] || 0;
      laneCursor[key] = index + 1;
      relationLanes.set(relation.id, index);
    }
  });
  layer.innerHTML = "";
  relationList.forEach((relation) => {
    const sources = relation.sourceIds.map(center).filter(Boolean);
    if (!sources.length) return;
    if (relation.type === "S") {
      const target = center(relation.targetId);
      if (!target) return;
      relation.sourceIds.forEach((sourceId) => {
        const source = center(sourceId);
        if (!source) return;
        const edge = trimLine(source, target, 28 * zoom, 30 * zoom);
        const index = relationLanes.get(`${relation.id}:${sourceId}`) || 0;
        const node = makeCurve(edge.start, edge.end, "#146e62", "arrow-green", "", laneOffset(index));
        makeCircle(node, 7 * zoom, "#146e62", "#146e62");
      });
      return;
    }
    if (relation.type === "A") {
      const target = center(relation.targetId);
      if (!target) return;
      const source = sources[0];
      const edge = trimLine(source, target, 28 * zoom, 30 * zoom);
      const index = relationLanes.get(`${relation.id}:${relation.sourceIds[0]}`) || 0;
      const node = makeCurve(edge.start, edge.end, "#51636c", "arrow-slate", "", laneOffset(index));
      makeCircle(node, 7 * zoom, "#ffffff", "#51636c");
      return;
    }
    if (relation.type === "M") {
      const target = center(relation.targetId);
      if (!target) return;
      const source = sources[0];
      const index = relationLanes.get(`${relation.id}:${relation.sourceIds[0]}`) || 0;
      const edge = trimLine(source, target, 28 * zoom, 30 * zoom);
      const node = makeCurve(
        edge.start,
        edge.end,
        "#a55a0c",
        "arrow-amber",
        "",
        laneOffset(index),
      );
      makeCircle(node, 10 * zoom, "#ffffff", "#a55a0c");
      makeText(node, "⊕", "#a55a0c", 14 * zoom, 600);
      return;
    }
    const index = relationLanes.get(relation.id) || 0;
    if (sources.length === 2) {
      const edge = trimLine(sources[0], sources[1], 28 * zoom, 28 * zoom);
      const node = makeCurve(
        edge.start,
        edge.end,
        "#694997",
        "",
        "6 5",
        laneOffset(index),
      );
      if (relation.type === "J") {
        makeCircle(node, 11 * zoom, "#ffffff", "#694997");
        makeText(node, "⊕", "#694997", 15 * zoom, 600);
      } else {
        const orders = relation.sourceIds
          .map((id) => version.propositions.find((prop) => prop.id === id)?.order)
          .filter(Boolean)
          .join("/");
        makeRect(node, Math.max(36, orders.length * 6 + 12) * zoom, 20 * zoom, "#ffffff", "#694997");
        makeText(node, orders || "/", "#694997", 9 * zoom);
      }
      return;
    }
    let hub = averagePoint(sources);
    if (!hub) return;
    if (index && sources.length >= 2) {
      hub = offsetPoint(sources[0], sources[sources.length - 1], 0.5, laneOffset(index));
    } else if (index) {
      hub = { x: hub.x, y: hub.y + laneOffset(index) };
    }
    sources.forEach((source) => {
      const edge = trimLine(source, hub, 28 * zoom, 13 * zoom);
      makeLine(edge.start, edge.end, "#694997", "", "6 5");
    });
    if (relation.type === "J") {
      makeCircle(hub, 11 * zoom, "#ffffff", "#694997");
      makeText(hub, "⊕", "#694997", 15 * zoom, 600);
      return;
    }
    const orders = relation.sourceIds
      .map((id) => version.propositions.find((prop) => prop.id === id)?.order)
      .filter(Boolean)
      .join(" / ");
    makeRect(hub, Math.max(40, orders.length * 7 + 14) * zoom, 22 * zoom, "#ffffff", "#694997");
    makeText(hub, orders || "/", "#694997", 10 * zoom);
  });
}

function averagePoint(points) {
  if (!points.length) return null;
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

function formatFormula(relation, version) {
  const order = (id) => version.propositions.find((prop) => prop.id === id)?.order || "?";
  if (relation.type === "J" || relation.type === "I") {
    return `${relation.type}(${relation.sourceIds.map(order).join(", ")})`;
  }
  return `${relation.type}(${relation.sourceIds.map(order).join(",")},${order(relation.targetId)})`;
}

function annotationReady(version) {
  return version.propositions.length > 0 && version.propositions.every((prop) => Boolean(prop.primary));
}

function taskAnnotationsReady() {
  return state.documents.every((doc) =>
    doc.assignments.every((userId) => {
      const version = getAnnotation(doc.id, userId, false);
      return version?.submitted && annotationReady(version);
    }),
  );
}

function renderResolveStage(phase = "proposition") {
  if (phase === "proposition") ensurePropositionResolutions();
  else ensureRelationResolutions();
  const items = state.resolutions.filter((item) => item.phase === phase);
  const docs = state.documents.filter((doc) =>
    phase === "proposition"
      ? submittedPropositionVersions(doc.id).length > 0
      : submittedRelationVersions(doc.id).length > 0,
  );
  const active = items.find((item) => item.id === runtime.modalData?.activeConflictId) || items.find((item) => item.status !== "resolved");
  const unresolved = items.filter((item) => item.status === "pending").length;
  const isProposition = phase === "proposition";
  return `
    <section class="page">
      <div class="page-header">
        <div><div class="eyebrow">${isProposition ? "阶段 03 · 命题裁定" : "阶段 05 · 关系裁定"}</div><h1>${isProposition ? "确定最终命题集合" : "确定最终关系版本"}</h1><p>${isProposition ? "人工比对不同命题划分和标签，形成后续关系标注使用的统一命题集合。" : "人工比对不同关系方案，选择版本或重新建立最终关系。"}</p></div>
        <div class="page-actions">
          <button class="button button-secondary" type="button" data-action="accept-consistent" data-phase="${phase}">${icon("badge-check")}通过一致项</button>
          <button class="button button-primary" type="button" data-action="${isProposition ? "lock-propositions" : "lock-relations"}" ${unresolved ? "disabled" : ""}>${icon(isProposition ? "arrow-right" : "lock-keyhole")}${isProposition ? "锁定命题并进入关系标注" : "锁定关系并进入结果输出"}</button>
        </div>
      </div>
      <div class="status-strip">
        <span>${icon("list-checks", 19)}</span>
        <div><strong>${unresolved ? `${unresolved} 条待裁定` : "全部条目已裁定"}</strong><small>共涉及 ${docs.length} 份文书、${items.length} 个比较条目；一致项可批量通过。</small></div>
      </div>
      <div class="resolution-layout">
        <section class="panel">
          <div class="panel-header compact"><div><h2>待核清单</h2><p>按文书和原文位置排列</p></div></div>
          <div class="conflict-list">
            ${items
              .map(
                (item) => `
                  <button class="conflict-item ${item.status === "resolved" ? "is-resolved" : ""} ${active?.id === item.id ? "is-active" : ""}" type="button" data-action="select-conflict" data-conflict-id="${item.id}">
                    <span><span class="tag ${item.kind === "relation" ? "blue" : "amber"}">${item.kind === "relation" ? "关系" : "标签"}</span><span class="tag ${item.status === "resolved" ? "green" : ""}">${item.status === "resolved" ? "已裁定" : item.status === "auto" ? "一致通过" : "待裁定"}</span></span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <small>${escapeHtml(getDoc(item.docId).name)} · ${escapeHtml(item.excerpt || "")}</small>
                  </button>
                `,
              )
              .join("") || '<div class="empty-state">暂无可比较条目</div>'}
          </div>
        </section>
        <section class="panel resolution-main">${active ? renderResolutionDetail(active) : '<div class="empty-state">请选择待核条目</div>'}</section>
      </div>
    </section>
  `;
}

function slug(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

function ensurePropositionResolutions() {
  let changed = false;
  state.documents.forEach((doc) => {
    const versions = submittedPropositionVersions(doc.id);
    if (!versions.length) return;
    const propMap = new Map();
    versions.forEach((version) => {
      version.propositions.forEach((prop) => {
        const key = prop.text.replace(/\s+/g, "");
        if (!propMap.has(key)) propMap.set(key, []);
        propMap.get(key).push({ version, prop });
      });
    });
    propMap.forEach((entries, text) => {
      const signatures = new Set(
        entries.map(({ prop, version }) => `${prop.primary || "PENDING"}|${prop.secondary || ""}|${version.id}`),
      );
      const labels = new Set(entries.map(({ prop }) => `${prop.primary || "PENDING"}|${prop.secondary || ""}`));
      const allPresent = entries.length === versions.length;
      if (signatures.size <= 1 && allPresent && !labels.has("PENDING|")) return;
      const id = `res-prop-${doc.id}-${slug(text)}`;
      if (!state.resolutions.some((item) => item.id === id)) {
        state.resolutions.push({
          id,
          docId: doc.id,
          kind: "label",
          phase: "proposition",
          title: text.length > 34 ? `${text.slice(0, 34)}…` : text,
          excerpt: text,
          matchText: text,
          status: labels.size === 1 && allPresent ? "auto" : "pending",
          draftMode: "adopt",
          draftVersionId: entries[0]?.version.id,
          finalPrimary: entries[0]?.prop.primary,
          finalSecondary: entries[0]?.prop.secondary,
          matchRange: {
            start: entries[0]?.prop.start,
            end: entries[0]?.prop.end,
          },
          note: "",
        });
        changed = true;
      }
    });
  });
  if (changed) saveState();
}

function ensureRelationResolutions() {
  let changed = false;
  state.documents.forEach((doc) => {
    const versions = submittedRelationVersions(doc.id);
    if (!versions.length) return;
    const relationMap = new Map();
    versions.forEach((version) => {
      version.relations.forEach((relation) => {
        const sourceOrders = relation.sourceIds
          .map((id) => version.propositions.find((prop) => prop.id === id)?.order || "")
          .sort();
        const targetOrder = version.propositions.find((prop) => prop.id === relation.targetId)?.order || "";
        const key = `${relation.type}|${sourceOrders.join("~")}|${targetOrder}`;
        if (!relationMap.has(key)) relationMap.set(key, []);
        relationMap.get(key).push({ version, relation });
      });
    });
    const keys = Array.from(relationMap.keys()).sort();
    const signature = keys.join("||") || "EMPTY";
    const allEmpty = versions.every((version) => version.relations.length === 0);
    const consistent = allEmpty || versions.every((version) => {
      const current = version.relations
        .map((relation) => {
          const sources = relation.sourceIds
            .map((id) => version.propositions.find((prop) => prop.id === id)?.order || "")
            .sort()
            .join("~");
          const target = version.propositions.find((prop) => prop.id === relation.targetId)?.order || "";
          return `${relation.type}|${sources}|${target}`;
        })
        .sort()
        .join("||");
      return current === signature;
    });
    const id = `res-rel-${doc.id}-${slug(signature)}`;
    const existing = state.resolutions.find((item) => item.id === id);
    if (existing) {
      if (consistent && existing.status === "pending") {
        existing.status = "auto";
        existing.title = allEmpty ? "未建立关系" : "关系方案一致";
        existing.note ||= "各版本关系结构一致，可批量通过。";
        changed = true;
      }
    } else {
      state.resolutions.push({
        id,
        docId: doc.id,
        kind: "relation",
        phase: "relation",
        title: allEmpty ? "未建立关系" : consistent ? "关系方案一致" : "关系结构存在差异",
        excerpt: allEmpty ? "各版本均未建立关系" : `${relationMap.size} 种关系方案`,
        relationKeys: keys,
        status: consistent ? "auto" : "pending",
        draftMode: "adopt",
        draftVersionId: versions[0]?.id,
        finalRelationType: "",
        note: consistent ? "各版本关系结构一致，可批量通过。" : "",
      });
      changed = true;
    }
  });
  if (changed) saveState();
}

function renderResolutionDetail(item) {
  const doc = getDoc(item.docId);
  const versions =
    item.phase === "relation"
      ? submittedRelationVersions(item.docId)
      : submittedPropositionVersions(item.docId);
  const draft = runtime.resolutionDrafts[item.id] || {
    mode: item.draftMode || "adopt",
    versionId: item.draftVersionId || versions[0]?.id,
    primary: item.finalPrimary || "",
    secondary: item.finalSecondary || "",
    note: item.note || "",
  };
  return `
    <div class="resolution-summary">
      <div><small>当前比较条目 · ${doc.name}</small><h2>${escapeHtml(item.title)}</h2></div>
      <span class="tag ${item.status === "resolved" ? "green" : item.status === "auto" ? "blue" : "amber"}">${item.status === "resolved" ? "已裁定" : item.status === "auto" ? "一致项" : "待裁定"}</span>
    </div>
    <div class="version-grid">
      ${versions
        .map((version) => {
          const user = getUser(version.userId);
          const value = item.kind === "label" ? matchProposition(version, item.matchText) : null;
          const label = value ? `${value.primary || "待标注"}${value.secondary ? ` / ${value.secondary}` : ""}` : "未创建该命题";
          const relationText =
            item.kind === "relation"
              ? version.relations.map((relation) => formatFormula(relation, version)).join("；") || "未建立关系"
              : "";
          const submittedAt =
            item.phase === "relation"
              ? version.relationSubmittedAt
              : version.propositionSubmittedAt;
          return `
            <article class="version-card ${draft.mode === "adopt" && draft.versionId === version.id ? "is-selected" : ""}">
              <header><span class="avatar small ${user.color}">${user.avatar}</span><span><strong>${user.name}</strong><small>${formatTime(submittedAt)}</small></span></header>
              <div class="version-value">
                ${item.kind === "label" && value ? `<span class="code ${tagClass(value.primary)}">${value.primary || "--"}</span><span>${escapeHtml(propTagName(value))}</span>` : ""}
                ${item.kind === "relation" ? `<span>${escapeHtml(relationText)}</span>` : ""}
              </div>
              <p>${item.kind === "relation" ? "该版本建立了上述关系结构，请结合原文判断连接对象和关系类型。" : value ? `字符 ${value.start}-${value.end}` : "该版本未识别到对应命题。"}</p>
              <button class="button ${draft.mode === "adopt" && draft.versionId === version.id ? "button-primary" : "button-secondary"} full" type="button" data-action="choose-version" data-version-id="${version.id}" data-conflict-id="${item.id}">${icon("check")}采纳此版本</button>
            </article>
          `;
        })
        .join("")}
    </div>
    <div class="resolution-editor">
      <div class="property-head"><span>最终结果</span><button class="text-button" type="button" data-action="reannotate" data-conflict-id="${item.id}">${icon("pencil")}重新标注</button></div>
      ${
        item.kind === "label"
          ? `<div class="form-grid">
              <label class="form-row"><span>一级标签</span><select data-input="resolution-primary"><option value="">待标注</option>${state.guide.primaries.map((tag) => `<option value="${tag.id}" ${draft.primary === tag.id ? "selected" : ""}>${tag.id} · ${escapeHtml(tag.name)}</option>`).join("")}</select></label>
              <label class="form-row"><span>二级标签</span><select data-input="resolution-secondary" ${draft.primary !== "GM" ? "disabled" : ""}><option value="">无</option>${state.guide.secondaries.filter((tag) => tag.parentId === "GM").map((tag) => `<option value="${tag.id}" ${draft.secondary === tag.id ? "selected" : ""}>${tag.id} · ${escapeHtml(tag.name)}</option>`).join("")}</select></label>
            </div>`
          : `<div class="form-row"><span>关系类型</span><select data-input="resolution-relation-type">${Object.entries(RELATION_META).map(([id, meta]) => `<option value="${id}" ${draft.relationType === id ? "selected" : ""}>${id} · ${escapeHtml(meta.name)}</option>`).join("")}</select></div>`
      }
      <label class="form-row"><span>裁定意见</span><textarea data-input="resolution-note" style="min-height:74px" placeholder="说明采用该结果的理由">${escapeHtml(draft.note)}</textarea></label>
    </div>
    <div class="resolution-footer">
      <span>${icon("history")}保留所有原始版本和裁定时间</span>
      <div><button class="button button-primary" type="button" data-action="save-resolution" data-conflict-id="${item.id}">${icon("save")}保存裁定</button></div>
    </div>
  `;
}

function matchProposition(version, text) {
  const normalized = text.replace(/\s+/g, "");
  return version.propositions.find((prop) => prop.text.replace(/\s+/g, "") === normalized);
}

function lockFinal() {
  if (state.resolutions.some((item) => item.status === "pending")) {
    showToast("仍有待裁定条目", "请先处理全部差异后再锁定最终版本。", "warning");
    return;
  }
  state.documents.forEach((doc) => {
    const versions = submittedVersions(doc.id);
    if (!versions.length) return;
    const final = clone(versions[0]);
    final.id = `final-${doc.id}`;
    final.userId = state.task.adjudicatorId;
    final.submitted = true;
    final.submittedAt = new Date().toISOString();
    state.resolutions
      .filter((item) => item.docId === doc.id)
      .forEach((resolution) => {
        if (resolution.kind === "label") {
          const prop = matchProposition(final, resolution.matchText);
          if (prop) {
            prop.primary = resolution.finalPrimary || prop.primary;
            prop.secondary = resolution.finalSecondary || "";
            prop.status = prop.primary ? "labeled" : "pending";
          }
        }
        if (resolution.kind === "relation") {
          const chosen = state.annotations.find((item) => item.id === resolution.draftVersionId) || versions[0];
          final.relations = chosen.relations
            .map((relation) => {
              const sourceIds = relation.sourceIds
                .map((sourceId) => {
                  const sourceText = chosen.propositions.find((prop) => prop.id === sourceId)?.text || "";
                  return matchProposition(final, sourceText)?.id;
                })
                .filter(Boolean);
              const targetText = chosen.propositions.find((prop) => prop.id === relation.targetId)?.text || "";
              const targetId = matchProposition(final, targetText)?.id || "";
              if (["S", "A", "M"].includes(relation.type) && (!sourceIds.length || !targetId)) return null;
              if (["J", "I"].includes(relation.type) && sourceIds.length < 2) return null;
              return {
                ...clone(relation),
                id: uid("rel-final"),
                type: resolution.finalRelationType || relation.type,
                sourceIds,
                targetId,
              };
            })
            .filter(Boolean);
        }
      });
    state.finalVersions[doc.id] = final;
  });
  state.task.stage = "export";
  state.task.status = "exported";
  state.task.lockedAt = new Date().toISOString();
  state.ui.selectedDocId = state.documents[0]?.id || "";
  saveState();
  render();
  showToast("最终版本已锁定", "主流程进入结果输出，后续修改需重新创建任务。");
}

function lockPropositionFinal() {
  const pending = state.resolutions.filter(
    (item) => item.phase === "proposition" && item.status === "pending",
  );
  if (pending.length) {
    showToast("仍有命题待裁定", "请先处理全部命题差异。", "warning");
    return;
  }
  state.documents.forEach((doc) => {
    const versions = submittedPropositionVersions(doc.id);
    if (!versions.length) return;
    const finalMap = new Map();
    versions.forEach((version) => {
      version.propositions.forEach((prop) => {
        const key = prop.text.replace(/\s+/g, "");
        if (!finalMap.has(key)) finalMap.set(key, clone(prop));
      });
    });
    state.resolutions
      .filter((item) => item.docId === doc.id && item.phase === "proposition")
      .forEach((resolution) => {
        const key = resolution.matchText.replace(/\s+/g, "");
        const chosen = state.annotations.find((item) => item.id === resolution.draftVersionId) || versions[0];
        const sourceProp = matchProposition(chosen, resolution.matchText);
        const baseProp = finalMap.get(key) || sourceProp;
        if (!baseProp) return;
        const nextProp = clone(baseProp);
        nextProp.primary = resolution.finalPrimary || sourceProp?.primary || "";
        nextProp.secondary = resolution.finalPrimary === "GM" ? resolution.finalSecondary || "" : "";
        nextProp.status = nextProp.primary ? "labeled" : "pending";
        nextProp.start = sourceProp?.start ?? baseProp.start;
        nextProp.end = sourceProp?.end ?? baseProp.end;
        finalMap.set(key, nextProp);
      });
    const finalProps = Array.from(finalMap.values())
      .sort((a, b) => a.start - b.start)
      .map((prop, index) => ({ ...prop, order: index + 1 }));
    state.finalPropositions[doc.id] = clone(finalProps);
    versions.forEach((version) => {
      version.propositions = clone(finalProps);
      version.relations = [];
      version.relationSubmitted = false;
      version.relationSubmittedAt = null;
      version.nodePositions = {};
    });
  });
  state.task.stage = "relation-annotate";
  state.task.propositionsResolvedAt = new Date().toISOString();
  const firstAnnotator = state.documents.flatMap((doc) => doc.assignments)[0] || "u-lin";
  state.ui.identity = `annotator:${firstAnnotator}`;
  state.ui.selectedDocId = state.documents.find((doc) => doc.assignments.includes(firstAnnotator))?.id || state.documents[0]?.id || "";
  state.ui.selectedPropId = "";
  saveState();
  render();
  showToast("最终命题集合已确定", "现在进入关系标注阶段，所有标注员都使用同一组命题。");
}

function lockRelationFinal() {
  const pending = state.resolutions.filter(
    (item) => item.phase === "relation" && item.status === "pending",
  );
  if (pending.length) {
    showToast("仍有关系待裁定", "请先处理全部关系差异。", "warning");
    return;
  }
  state.documents.forEach((doc) => {
    const versions = submittedRelationVersions(doc.id);
    if (!versions.length) return;
    const resolution = state.resolutions.find(
      (item) => item.docId === doc.id && item.phase === "relation",
    );
    const chosen =
      versions.find((version) => version.id === resolution?.draftVersionId) ||
      versions[0];
    const final = clone(chosen);
    final.id = `final-${doc.id}`;
    final.userId = state.task.adjudicatorId;
    final.submitted = true;
    final.submittedAt = new Date().toISOString();
    if (resolution?.finalRelationType) {
      final.relations = final.relations.map((relation) => ({
        ...relation,
        type: resolution.finalRelationType,
      }));
    }
    state.finalVersions[doc.id] = final;
  });
  state.task.stage = "export";
  state.task.status = "exported";
  state.task.relationsResolvedAt = new Date().toISOString();
  state.task.lockedAt = state.task.relationsResolvedAt;
  saveState();
  render();
  showToast("最终关系已锁定", "主流程进入结果输出。");
}

function renderExportStage(identity) {
  const options = [
    { id: "json", label: "JSON", detail: "模型训练结构化数据", real: true },
    { id: "csv", label: "CSV", detail: "命题与关系数据表", real: true },
    { id: "svg", label: "SVG", detail: "可编辑论证图", real: true },
    { id: "xlsx", label: "XLSX", detail: "Excel 数据表（演示记录）", real: false },
    { id: "png", label: "PNG", detail: "高清论证图（演示记录）", real: false },
    { id: "jpg", label: "JPG", detail: "图片格式（演示记录）", real: false },
  ];
  const finalVersions = Object.values(state.finalVersions);
  const propCount = finalVersions.reduce((sum, version) => sum + version.propositions.length, 0);
  const relationCount = finalVersions.reduce((sum, version) => sum + version.relations.length, 0);
  return `
    <section class="page">
      <div class="page-header">
        <div><div class="eyebrow">阶段 06 · 最终数据</div><h1>结果输出</h1><p>结果已锁定，可查看、下载与追溯指南版本；修改需重新创建任务。</p></div>
        <div class="page-actions">
          <button class="button button-secondary" type="button" data-action="view-json">${icon("braces")}查看 JSON</button>
          <button class="button button-primary" type="button" data-action="generate-export">${icon("download")}生成导出文件</button>
        </div>
      </div>
      <div class="status-strip">
        <span>${icon("lock-keyhole", 19)}</span>
        <div><strong>最终版本已锁定</strong><small>锁定于 ${formatTime(state.task.lockedAt)}；导出数据绑定指南 ${state.guide.version}，并记录下载用户。</small></div>
      </div>
      <div class="export-grid" style="margin-top:18px">
        <section class="panel">
          <div class="panel-header"><div><h2>导出配置</h2><p>JSON、CSV、SVG 会真实下载；其余格式仅记录原型演示行为。</p></div></div>
          <div class="panel-body">
            <div class="option-grid">
              ${options
                .map(
                  (option) => `
                    <label class="export-option">
                      <input class="checkbox" type="checkbox" data-input="export-option" value="${option.id}" ${["json", "csv", "svg"].includes(option.id) ? "checked" : ""}/>
                      <span class="code ${option.real ? "green" : "slate"}">${option.label}</span>
                      <span><strong>${option.label} ${option.real ? "数据文件" : "记录"}</strong><small>${option.detail}</small></span>
                    </label>
                  `,
                )
                .join("")}
            </div>
            <div class="form-row" style="margin-top:16px"><span>导出文件命名</span><input value="劳务合同纠纷论证标注_2026-A_${state.guide.version}" data-input="export-name"/></div>
          </div>
        </section>
        <aside class="side-stack">
          <section class="panel">
            <div class="panel-header compact"><div><h2>数据概览</h2><p>指南 ${state.guide.version}</p></div><span class="tag green">已裁定</span></div>
            <div class="summary-grid">
              <div><span>裁判文书</span><strong>${state.documents.length}</strong></div>
              <div><span>命题总数</span><strong>${propCount}</strong></div>
              <div><span>关系总数</span><strong>${relationCount}</strong></div>
              <div><span>裁定条目</span><strong>${state.resolutions.length}</strong></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header compact"><div><h2>最近导出</h2><p>记录用户、格式与指南版本</p></div></div>
            <div class="export-history">
              ${
                state.exports.length
                  ? state.exports
                      .slice(0, 8)
                      .map(
                        (item) => `<div class="history-row"><span class="history-icon">${icon("file-archive")}</span><span class="history-copy"><strong>${escapeHtml(item.name)}</strong><small>${getUser(item.userId).name} · ${formatTime(item.createdAt)} · ${item.format} · ${item.simulated ? "演示记录" : "已下载"}</small></span></div>`,
                      )
                      .join("")
                  : '<div class="empty-state" style="min-height:100px">暂无导出记录</div>'
              }
            </div>
          </section>
        </aside>
      </div>
    </section>
  `;
}

function renderTeaching(identity) {
  if (identity.role === "student") return renderStudentTeaching(identity);
  if (["teacher", "admin"].includes(identity.role)) return renderTeacherTeaching(identity);
  return renderPermission("当前身份没有教学管理权限。", "请切换为教师或学生身份。");
}

function renderTeacherTeaching() {
  const exists = state.teaching.exercises.find((item) => item.id === state.ui.selectedExerciseId);
  const selected = exists || state.teaching.exercises[0] || null;
  if (selected && state.ui.selectedExerciseId !== selected.id) state.ui.selectedExerciseId = selected.id;
  const doc = selected ? getDoc(selected.docId) : null;
  const standard = selected ? getExerciseStandard(selected) : null;
  const versions = doc ? submittedVersions(doc.id) : [];
  if (runtime.modalData?.teacherWorkspace && selected) {
    const context = annotationContext();
    if (context) return renderAnnotationWorkspace(context, false);
  }
  return `
    <section class="page">
      <div class="page-header">
        <div><div class="eyebrow">教学模式 · 教师端</div><h1>练习与标准答案</h1><p>教师创建练习、编写或引用标准答案，再将练习发布给学生。</p></div>
      </div>
      <div class="teaching-layout">
        <section class="panel">
          <div class="panel-header compact"><div><h2>练习列表</h2><p>${state.teaching.exercises.length} 个教学练习</p></div><button class="icon-button bordered" type="button" data-action="new-exercise" aria-label="创建教学练习">${icon("plus")}</button></div>
          <div class="exercise-list">
            ${state.teaching.exercises
              .map(
                (item) => `<div class="exercise-item ${selected?.id === item.id ? "is-active" : ""}">
                  <button class="exercise-row" type="button" data-action="select-exercise" data-exercise-id="${item.id}">
                    <span class="tag ${item.published ? "green" : "amber"}">${item.published ? "已发布" : "草稿"}</span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <small>${escapeHtml(getDoc(item.docId)?.name || "未绑定文书")}</small>
                  </button>
                  <button class="icon-button danger exercise-delete" type="button" data-action="delete-exercise" data-exercise-id="${item.id}" aria-label="删除练习">${icon("trash-2", 15)}</button>
                </div>`,
              )
              .join("") || '<div class="empty-state">暂无教学练习</div>'}
          </div>
        </section>
        <section class="panel">
          ${
            selected && doc
              ? `
                <div class="panel-header">
                  <div><h2>${escapeHtml(selected.title)}</h2><p>${escapeHtml(doc.name)}</p></div>
                  <div class="panel-actions">
                    <button class="button button-secondary" type="button" data-action="edit-standard" data-exercise-id="${selected.id}">${icon("pencil")}${standard ? "编辑标准答案" : "编写标准答案"}</button>
                    <button class="button button-primary" type="button" data-action="save-exercise" data-exercise-id="${selected.id}">${icon("send")}${selected.published ? "更新发布" : "发布练习"}</button>
                  </div>
                </div>
                <div class="panel-body">
                  <label class="form-row"><span>练习名称</span><input data-input="exercise-title" value="${escapeHtml(selected.title)}"/></label>
                  <div class="form-grid">
                    <label class="form-row"><span>练习文书</span><select data-input="exercise-doc">${state.documents.map((item) => `<option value="${item.id}" ${selected.docId === item.id ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select></label>
                    <label class="form-row"><span>标准答案来源</span><select data-input="exercise-standard">
                      <option value="" ${!selected.standardVersionId ? "selected" : ""}>教师自定义标准答案</option>
                      ${versions.map((version) => `<option value="${version.id}" ${selected.standardVersionId === version.id ? "selected" : ""}>${getUser(version.userId).name}的提交版本 · ${formatTime(version.submittedAt)}</option>`).join("")}
                    </select></label>
                  </div>
                  <div class="form-grid">
                    <label class="form-row"><span>发布状态</span><select data-input="exercise-published"><option value="true" ${selected.published ? "selected" : ""}>已发布</option><option value="false" ${!selected.published ? "selected" : ""}>草稿</option></select></label>
                  </div>
                  <label class="form-row"><span>教师标准说明</span><textarea data-input="exercise-note" style="min-height:150px">${escapeHtml(selected.note)}</textarea></label>
                  <div class="status-strip"><span>${icon(standard ? "circle-check" : "triangle-alert", 19)}</span><div><strong>${standard ? `标准答案已准备：${standard.propositions.length} 个命题、${standard.relations.length} 条关系` : "尚未准备标准答案"}</strong><small>${standard ? "学生提交后可逐项查看命题、标签和关系差异。" : "可以引用已提交标注版本，也可以点击“编写标准答案”由教师直接标注。"}</small></div></div>
                </div>
              `
              : '<div class="empty-state"><div>${icon("book-plus", 28)}<strong>暂无教学练习</strong><p>点击左侧加号创建练习并绑定一份裁判文书。</p></div></div>'
          }
        </section>
      </div>
    </section>
  `;
}

function renderStudentTeaching() {
  const exercises = state.teaching.exercises.filter((item) => {
    const standard = getExerciseStandard(item);
    return item.published && standard?.submitted && standard.propositions.length;
  });
  if (!exercises.length) return renderPermission("暂无已发布练习。", "教师发布标准样例后，学生即可进入独立标注。");
  const exercise = exercises.find((item) => item.id === state.ui.selectedExerciseId) || exercises[0];
  state.ui.selectedExerciseId = exercise.id;
  const submission = exercise.studentSubmission;
  if (runtime.modalData?.studentWorkspace && !submission?.submitted) {
    const context = annotationContext();
    if (context) return renderAnnotationWorkspace(context, false);
  }
  const comparison = exercise.comparison;
  return `
    <section class="page">
      <div class="page-header">
        <div><div class="eyebrow">教学模式 · 独立标注</div><h1>${escapeHtml(exercise.title)}</h1><p>先独立完成命题与关系标注，再与教师标准答案逐项对照。</p></div>
        <div class="page-actions">
          ${submission?.submitted ? `<button class="button button-secondary" type="button" data-action="reopen-student" data-exercise-id="${exercise.id}">${icon("pencil")}重新练习</button>` : `<button class="button button-primary" type="button" data-action="start-student" data-exercise-id="${exercise.id}">${icon("play")}${submission ? "继续标注" : "开始标注"}</button>`}
          ${submission?.submitted ? `<button class="button button-primary" type="button" data-action="compare-student" data-exercise-id="${exercise.id}">${icon("git-compare")}查看对照</button>` : ""}
        </div>
      </div>
      <div class="teaching-layout">
        <section class="panel">
          <div class="panel-header compact"><div><h2>已发布练习</h2><p>${exercises.length} 个可参与样例</p></div></div>
          <div class="exercise-list">
            ${exercises.map((item) => `<button class="exercise-row ${item.id === exercise.id ? "is-active" : ""}" type="button" data-action="select-exercise" data-exercise-id="${item.id}"><span class="tag ${item.studentSubmission?.submitted ? "green" : "amber"}">${item.studentSubmission?.submitted ? "已提交" : "未完成"}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(getDoc(item.docId)?.name || "")}</small></button>`).join("")}
          </div>
        </section>
        <section class="panel">
          ${comparison ? renderComparison(comparison, exercise) : renderStudentIntro(exercise)}
        </section>
      </div>
    </section>
  `;
}

function renderStudentIntro(exercise) {
  const submission = exercise.studentSubmission;
  return `
    <div class="panel-body">
      <div class="status-strip"><span>${icon("book-open", 19)}</span><div><strong>独立副本已隔离</strong><small>你的命题、标签和关系保存在浏览器本地，不会修改教师标准或研究任务。</small></div></div>
      <div class="check-list" style="padding:22px 0 0">
        <li>${icon("circle-check")}从裁判理由原文选择连续文本</li>
        <li>${icon("circle-check")}为命题选择一级标签；GM 继续选择二级标签</li>
        <li>${icon("circle-check")}建立 S/A/J/M/I 关系并检查论证图</li>
        <li>${icon("circle-check")}提交后查看命题、标签和关系差异</li>
      </div>
      <div style="margin-top:22px">
        <button class="button button-primary" type="button" data-action="start-student" data-exercise-id="${exercise.id}">${icon("play")}${submission ? "继续上次标注" : "开始独立标注"}</button>
      </div>
    </div>
  `;
}

function renderComparison(comparison, exercise) {
  return `
    <div class="panel-header"><div><h2>标准答案对照</h2><p>${escapeHtml(exercise.title)} · 命题、标签与关系</p></div><span class="tag ${comparison.overall === "excellent" ? "green" : comparison.overall === "good" ? "blue" : "amber"}">${comparison.overall === "excellent" ? "高度一致" : comparison.overall === "good" ? "基本一致" : "需要复盘"}</span></div>
    <div class="comparison-summary">
      <div class="comparison-stat"><span>匹配命题</span><strong>${comparison.matched}</strong></div>
      <div class="comparison-stat"><span>遗漏命题</span><strong>${comparison.missing}</strong></div>
      <div class="comparison-stat"><span>新增命题</span><strong>${comparison.extra}</strong></div>
      <div class="comparison-stat"><span>关系差异</span><strong>${comparison.relationDiff}</strong></div>
    </div>
    <div class="comparison-rows">
      ${comparison.rows
        .map(
          (row) => `
            <div class="comparison-row">
              <span><span class="tag ${row.status === "匹配" ? "green" : row.status === "标签不同" ? "amber" : row.status === "遗漏" ? "red" : "blue"}">${row.status}</span></span>
              <div class="comparison-cell"><small>教师标准</small><strong>${escapeHtml(row.standard)}</strong><span class="muted">${escapeHtml(row.standardTag)}</span></div>
              <div class="comparison-cell"><small>你的标注</small><strong>${escapeHtml(row.student || "未创建")}</strong><span class="muted">${escapeHtml(row.studentTag)}</span></div>
            </div>
          `,
        )
        .join("")}
    </div>
    <div class="panel-body" style="background:var(--surface-soft)">
      <div class="property-head"><span>教师标准说明</span></div>
      <p style="color:var(--ink-soft)">${escapeHtml(exercise.note)}</p>
    </div>
  `;
}

function closeModal(renderAfter = true) {
  runtime.modal = null;
  runtime.modalData = null;
  runtime.guideDraft = null;
  runtime.upload = null;
  $("#modal-root").innerHTML = "";
  if (renderAfter) render();
}

function openModal(type, data = {}) {
  runtime.modal = type;
  runtime.modalData = data;
  if (type === "guide") runtime.guideDraft = clone(state.guide);
  if (type === "upload") runtime.upload = { fileName: "", name: "", type: "DOCX" };
  if (type === "personnel") {
    const existing = data.userId ? getUser(data.userId) : null;
    runtime.modalData.personnelDraft = existing
      ? clone(existing)
      : {
          id: "",
          name: "",
          roles: ["annotator"],
          avatar: "人",
          color: "blue",
          isNew: true,
        };
  }
  renderModal();
}

function renderModal() {
  if (!runtime.modal) return;
  const content = {
    upload: renderUploadModal,
    guide: renderGuideModal,
    assignment: renderAssignmentModal,
    document: renderDocumentModal,
    json: renderJsonModal,
    personnel: renderPersonnelModal,
  }[runtime.modal];
  $("#modal-root").innerHTML = `<div class="modal-backdrop" data-action="backdrop"><section class="modal ${runtime.modal === "guide" || runtime.modal === "json" ? "xwide" : ["assignment", "personnel"].includes(runtime.modal) ? "wide" : ""}" role="dialog" aria-modal="true">${content ? content() : ""}</section></div>`;
  refreshIcons();
}

function modalHeader(eyebrow, title) {
  return `<header class="modal-header"><div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2></div><button class="icon-button" type="button" data-action="close-modal" aria-label="关闭">${icon("x")}</button></header>`;
}

function renderUploadModal() {
  return `
    ${modalHeader("文档导入", "上传裁判文书")}
    <div class="modal-body">
      <label class="upload-zone">
        ${icon("cloud-upload", 28)}
        <strong>${runtime.upload?.fileName ? escapeHtml(runtime.upload.fileName) : "选择 PDF、DOCX 或 TXT 文件"}</strong>
        <small>原型模拟智能提取；可随后粘贴正文并人工校正</small>
        <input class="is-hidden" type="file" accept=".pdf,.docx,.txt" data-input="upload-file"/>
      </label>
      <div class="form-grid">
        <label class="form-row"><span>文书名称</span><input data-input="upload-name" value="${escapeHtml(runtime.upload?.name || "")}" placeholder="例如：张某诉某公司合同纠纷案"/></label>
        <label class="form-row"><span>案例类型</span><select data-input="upload-type"><option>普通案例</option><option>参考案例</option><option>指导性案例</option></select></label>
      </div>
      <label class="form-row"><span>裁判理由正文</span><textarea data-input="upload-text" placeholder="可直接粘贴或输入测试文本；留空时载入内置模拟文本">${escapeHtml(runtime.upload?.text || "")}</textarea></label>
      <label class="form-row"><span>提取方式</span><select data-input="upload-extraction"><option value="ready">智能识别并人工校正</option><option value="corrected">手动指定裁判理由范围</option></select></label>
    </div>
    <footer class="modal-footer"><button class="button button-secondary" type="button" data-action="close-modal">取消</button><button class="button button-primary" type="button" data-action="confirm-upload">${icon("upload")}加入文档列表</button></footer>
  `;
}

function renderGuideModal() {
  const guide = runtime.guideDraft || state.guide;
  return `
    ${modalHeader("指南导入与配置", `${guide.version} · ${state.guide.locked ? "已锁定（只读）" : "发布前可编辑"}`)}
    <div class="modal-body">
      <div class="form-grid">
        <label class="form-row"><span>导入指南文件</span><input type="file" accept=".docx,.pdf,.xlsx,.json,.txt" data-input="guide-file" ${state.guide.locked ? "disabled" : ""}/></label>
        <label class="form-row"><span>版本号</span><input data-input="guide-meta" data-field="version" value="${escapeHtml(guide.version)}" ${state.guide.locked ? "disabled" : ""}/></label>
      </div>
      <label class="form-row"><span>来源文件</span><input data-input="guide-meta" data-field="source" value="${escapeHtml(guide.source)}" ${state.guide.locked ? "disabled" : ""}/></label>
      <div class="guide-editor">
        ${renderGuideEditorSection("primary", "一级标签", guide.primaries, ["id", "name", "description"])}
        ${renderGuideEditorSection("secondary", "二级标签", guide.secondaries, ["id", "parentId", "name", "description"])}
      </div>
      <div class="editor-section" style="margin-top:15px">
        <div class="editor-head"><strong>关系类型</strong><span class="muted">S / A / J / M / I</span></div>
        <div class="editor-rows">${Object.entries(RELATION_META).map(([id, meta]) => `<div class="editor-row"><span class="code ${id === "S" ? "green" : id === "A" ? "slate" : id === "M" ? "amber" : "purple"}">${id}</span><input value="${escapeHtml(meta.name)}" disabled/><input value="${escapeHtml(meta.formula)} ${escapeHtml(meta.description)}" disabled/><span></span></div>`).join("")}</div>
      </div>
    </div>
    <footer class="modal-footer"><button class="button button-secondary" type="button" data-action="close-modal">关闭</button><button class="button button-primary" type="button" data-action="save-guide" ${state.guide.locked ? "disabled" : ""}>${icon("save")}保存指南</button></footer>
  `;
}

function renderGuideEditorSection(section, title, rows, fields) {
  return `
    <div class="editor-section">
      <div class="editor-head"><strong>${title}</strong><button class="text-button" type="button" data-action="add-guide-row" data-section="${section}" ${state.guide.locked ? "disabled" : ""}>${icon("plus")}新增</button></div>
      <div class="editor-rows">
        ${rows
          .map(
            (row, index) => `
              <div class="editor-row">
                ${fields.map((field) => `<input data-input="guide-row" data-section="${section}" data-id="${escapeHtml(row.id)}" data-field="${field}" value="${escapeHtml(row[field] || "")}" placeholder="${field}" ${state.guide.locked ? "disabled" : ""}/>`).join("")}
                <div class="editor-actions">
                  <button class="icon-button" type="button" data-action="move-guide-row" data-section="${section}" data-id="${row.id}" data-direction="-1" aria-label="上移" ${state.guide.locked || index === 0 ? "disabled" : ""}>${icon("arrow-up")}</button>
                  <button class="icon-button" type="button" data-action="move-guide-row" data-section="${section}" data-id="${row.id}" data-direction="1" aria-label="下移" ${state.guide.locked || index === rows.length - 1 ? "disabled" : ""}>${icon("arrow-down")}</button>
                  <button class="icon-button danger" type="button" data-action="delete-guide-row" data-section="${section}" data-id="${row.id}" aria-label="删除" ${state.guide.locked ? "disabled" : ""}>${icon("trash-2")}</button>
                </div>
              </div>
            `,
          )
          .join("") || '<div class="empty-state" style="min-height:90px">暂无条目</div>'}
      </div>
    </div>
  `;
}

function renderAssignmentModal() {
  const doc = getDoc(runtime.modalData?.docId);
  if (!doc) return "";
  return `
    ${modalHeader("人员分配", doc.name)}
    <div class="modal-body">
      <label class="form-row"><span>选择标注员（可多人独立标注）</span></label>
      <div class="checkbox-grid">
        ${usersForRole("annotator").map((user) => `<label class="check-option"><input type="checkbox" data-input="assignment-user" value="${user.id}" ${doc.assignments.includes(user.id) ? "checked" : ""}/><span class="avatar small ${user.color}">${user.avatar}</span><span>${escapeHtml(user.name)}</span></label>`).join("")}
      </div>
      <label class="form-row" style="margin-top:16px"><span>主裁定者</span><select data-input="assignment-adjudicator">${usersForRole("adjudicator").map((user) => `<option value="${user.id}" ${state.task.adjudicatorId === user.id ? "selected" : ""}>${escapeHtml(user.name)} · 裁定者</option>`).join("")}</select></label>
      <p class="muted">发布后仍可追加标注员，但已提交版本不会被覆盖。</p>
    </div>
    <footer class="modal-footer"><button class="button button-secondary" type="button" data-action="close-modal">取消</button><button class="button button-primary" type="button" data-action="save-assignment" data-doc-id="${doc.id}">${icon("save")}保存分配</button></footer>
  `;
}

function renderPersonnelModal() {
  const draft = runtime.modalData?.personnelDraft;
  if (!draft) return "";
  const isNew = !draft.id;
  const annotatorTasks = draft.id
    ? state.documents.filter((doc) => doc.assignments.includes(draft.id)).length
    : 0;
  return `
    ${modalHeader("人员与职责", isNew ? "添加任务人员" : `编辑 ${escapeHtml(draft.name)}`)}
    <div class="modal-body">
      <div class="form-grid">
        <label class="form-row"><span>姓名</span><input data-input="personnel-name" value="${escapeHtml(draft.name)}" placeholder="输入人员姓名"/></label>
        <label class="form-row"><span>头像颜色</span><select data-input="personnel-color">
          <option value="" ${draft.color === "" ? "selected" : ""}>默认绿色</option>
          <option value="blue" ${draft.color === "blue" ? "selected" : ""}>蓝色</option>
          <option value="amber" ${draft.color === "amber" ? "selected" : ""}>橙色</option>
          <option value="purple" ${draft.color === "purple" ? "selected" : ""}>紫色</option>
          <option value="slate" ${draft.color === "slate" ? "selected" : ""}>灰色</option>
        </select></label>
      </div>
      <div class="form-row">
        <span>分配身份与职责（可多选）</span>
        <div class="checkbox-grid">
          <label class="check-option"><input type="checkbox" data-input="personnel-role" value="admin" ${draft.roles.includes("admin") ? "checked" : ""}/><span>${icon("shield-check", 15)}项目管理员</span></label>
          <label class="check-option"><input type="checkbox" data-input="personnel-role" value="teacher" ${draft.roles.includes("teacher") ? "checked" : ""}/><span>${icon("presentation", 15)}教师</span></label>
          <label class="check-option"><input type="checkbox" data-input="personnel-role" value="annotator" ${draft.roles.includes("annotator") ? "checked" : ""}/><span>${icon("pen-line", 15)}标注员</span></label>
          <label class="check-option"><input type="checkbox" data-input="personnel-role" value="adjudicator" ${draft.roles.includes("adjudicator") ? "checked" : ""}/><span>${icon("gavel", 15)}裁定者</span></label>
          <label class="check-option"><input type="checkbox" data-input="personnel-role" value="student" ${draft.roles.includes("student") ? "checked" : ""}/><span>${icon("graduation-cap", 15)}学生</span></label>
        </div>
      </div>
      ${
        !isNew
          ? `<div class="status-strip"><span>${icon("clipboard-check", 19)}</span><div><strong>当前任务分工</strong><small>${draft.roles.includes("annotator") ? `${annotatorTasks} 份标注任务` : "不承担标注任务"}${state.task.adjudicatorId === draft.id ? " · 当前主裁定者" : ""}</small></div></div>`
          : ""
      }
      <p class="muted" style="margin-top:12px">同一人员可同时拥有管理员、标注员和裁定者身份，系统会按所选身份出现在对应分配列表中。</p>
    </div>
    <footer class="modal-footer">
      ${!isNew ? `<button class="button button-danger" type="button" data-action="delete-personnel" data-user-id="${draft.id}">${icon("trash-2")}删除人员</button>` : ""}
      <button class="button button-secondary" type="button" data-action="close-modal">取消</button>
      <button class="button button-primary" type="button" data-action="save-personnel">${icon("save")}保存人员与职责</button>
    </footer>
  `;
}

function renderDocumentModal() {
  const doc = getDoc(runtime.modalData?.docId);
  if (!doc) return "";
  return `
    ${modalHeader("文档校正", doc.name)}
    <div class="modal-body">
      <div class="form-grid">
        <label class="form-row"><span>文书名称</span><input data-input="document-name" value="${escapeHtml(doc.name)}"/></label>
        <label class="form-row"><span>案例类型</span><select data-input="document-type"><option ${doc.caseType === "普通案例" ? "selected" : ""}>普通案例</option><option ${doc.caseType === "参考案例" ? "selected" : ""}>参考案例</option><option ${doc.caseType === "指导性案例" ? "selected" : ""}>指导性案例</option></select></label>
      </div>
      <div class="form-grid">
        <label class="form-row"><span>裁判理由起点</span><input type="number" data-input="document-start" value="${doc.reasonStart}"/></label>
        <label class="form-row"><span>裁判理由终点</span><input type="number" data-input="document-end" value="${doc.reasonEnd}"/></label>
      </div>
      <label class="form-row"><span>正文（修改后按命题原文本重新定位字符索引）</span><textarea data-input="document-text" style="min-height:260px">${escapeHtml(doc.sourceText)}</textarea></label>
    </div>
    <footer class="modal-footer"><button class="button button-secondary" type="button" data-action="close-modal">取消</button><button class="button button-primary" type="button" data-action="save-document" data-doc-id="${doc.id}">${icon("save")}保存校正</button></footer>
  `;
}

function renderJsonModal() {
  const payload = buildExportPayload();
  return `
    ${modalHeader("结构化数据", "最终 JSON 预览")}
    <div class="modal-body"><pre style="margin:0;white-space:pre-wrap;font-size:11px">${escapeHtml(JSON.stringify(payload, null, 2))}</pre></div>
    <footer class="modal-footer"><button class="button button-primary" type="button" data-action="close-modal">关闭</button></footer>
  `;
}

function buildExportPayload() {
  return {
    task: clone(state.task),
    guideVersion: clone(state.guide),
    documents: state.documents.map((doc) => {
      const annotation = state.finalVersions[doc.id] || submittedVersions(doc.id)[0];
      return {
        id: doc.id,
        name: doc.name,
        caseType: doc.caseType,
        reasonRange: { start: doc.reasonStart, end: doc.reasonEnd },
        propositions:
          annotation?.propositions.map((prop) => ({
            order: prop.order,
            text: prop.text,
            characterIndex: { start: prop.start, end: prop.end },
            primaryTag: prop.primary || null,
            secondaryTag: prop.secondary || null,
          })) || [],
        relations:
          annotation?.relations.map((relation) => ({
            type: relation.type,
            sources: relation.sourceIds.map((id) => annotation.propositions.find((prop) => prop.id === id)?.order || null),
            target: annotation.propositions.find((prop) => prop.id === relation.targetId)?.order || null,
            reason: relation.reason || "",
          })) || [],
      };
    }),
    resolutions: clone(state.resolutions),
    exportedAt: new Date().toISOString(),
  };
}

function generateExport() {
  const selected = $$('[data-input="export-option"]:checked').map((input) => input.value);
  if (!selected.length) {
    showToast("未选择导出格式", "请至少选择一种导出文件。", "warning");
    return;
  }
  const baseName = $('[data-input="export-name"]')?.value.trim() || `论证标注_${state.guide.version}`;
  const payload = buildExportPayload();
  selected.forEach((format) => {
    const name = `${baseName}.${format}`;
    if (format === "json") downloadBlob(JSON.stringify(payload, null, 2), name, "application/json;charset=utf-8");
    if (format === "csv") downloadBlob(buildCsv(payload), name, "text/csv;charset=utf-8");
    if (format === "svg") {
      const doc = state.documents[0];
      const version = state.finalVersions[doc.id] || submittedVersions(doc.id)[0];
      downloadBlob(buildSvg(version), `${baseName}.svg`, "image/svg+xml;charset=utf-8");
    }
    state.exports.unshift({
      id: uid("export"),
      name,
      format: format.toUpperCase(),
      userId: getIdentity().id,
      createdAt: new Date().toISOString(),
      simulated: ["xlsx", "png", "jpg"].includes(format),
    });
  });
  saveState();
  render();
  showToast("导出任务已处理", "真实格式已触发浏览器下载，模拟格式已写入导出记录。");
}

function buildCsv(payload) {
  const rows = [["文书ID", "文书名称", "命题序号", "命题文本", "起点", "终点", "一级标签", "二级标签", "关系表达式"]];
  payload.documents.forEach((doc) => {
    doc.propositions.forEach((prop) => {
      const relations = doc.relations
        .filter((relation) => relation.sources.includes(prop.order) || relation.target === prop.order)
        .map((relation) => `${relation.type}(${[...relation.sources, relation.target].filter(Boolean).join(",")})`)
        .join("；");
      rows.push([doc.id, doc.name, prop.order, prop.text, prop.characterIndex.start, prop.characterIndex.end, prop.primaryTag || "", prop.secondaryTag || "", relations]);
    });
  });
  return `\ufeff${rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n")}`;
}

function buildSvg(version) {
  ensureNodePositions(version);
  const width = 1000;
  const height = 640;
  const point = (pos) => ({ x: (pos.x / 100) * width, y: (pos.y / 100) * height });
  const midpoint = (a, b, ratio = 0.5) => ({ x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio });
  const trimLine = (source, target, sourcePadding = 34, targetPadding = 38) => {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / length;
    const uy = dy / length;
    return {
      start: { x: source.x + ux * sourcePadding, y: source.y + uy * sourcePadding },
      end: { x: target.x - ux * targetPadding, y: target.y - uy * targetPadding },
    };
  };
  const line = (source, target, stroke, marker = "", dash = "") =>
    `<line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}" stroke="${stroke}" stroke-width="2"${dash ? ` stroke-dasharray="${dash}"` : ""}${marker ? ` marker-end="url(#${marker})"` : ""}/>`;
  const pairKey = (ids) => [...ids].sort().join("|");
  const laneOffset = (index) =>
    index === 0 ? 0 : Math.ceil(index / 2) * 44 * (index % 2 === 1 ? 1 : -1);
  const offsetPoint = (source, target, ratio, offset) => {
    const center = midpoint(source, target, ratio);
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    return {
      x: center.x + (-dy / length) * offset,
      y: center.y + (dx / length) * offset,
    };
  };
  const curve = (source, target, stroke, marker = "", dash = "", offset = 0) => {
    const center = midpoint(source, target);
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const normal = { x: -dy / length, y: dx / length };
    const control = {
      x: center.x + normal.x * offset * 2,
      y: center.y + normal.y * offset * 2,
    };
    const middle = {
      x: center.x + normal.x * offset,
      y: center.y + normal.y * offset,
    };
    const path =
      Math.abs(offset) < 0.5
        ? `M ${source.x} ${source.y} L ${target.x} ${target.y}`
        : `M ${source.x} ${source.y} Q ${control.x} ${control.y} ${target.x} ${target.y}`;
    return {
      markup: `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}${marker ? ` marker-end="url(#${marker})"` : ""}/>`,
      middle,
    };
  };
  const circle = (center, radius, fill, stroke) =>
    `<circle cx="${center.x}" cy="${center.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  const text = (center, value, fill, size = 13, offset = 0) =>
    `<text x="${center.x}" y="${center.y + offset}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-weight="700" font-family="Microsoft YaHei, sans-serif" fill="${fill}">${value}</text>`;
  const nodes = version.propositions
    .map((prop) => {
      const pos = point(version.nodePositions[prop.id]);
      return `<g><circle cx="${pos.x}" cy="${pos.y}" r="34" fill="#fff" stroke="${prop.primary === "GM" ? "#694997" : prop.primary === "SM" ? "#a55a0c" : prop.primary === "GF" ? "#245f9e" : "#146e62"}" stroke-width="3"/><text x="${pos.x}" y="${pos.y + 2}" text-anchor="middle" font-size="16" font-weight="700" fill="#17211f">${prop.order}</text><text x="${pos.x}" y="${pos.y + 48}" text-anchor="middle" font-size="12" fill="#4d5d58">${propTag(prop)}</text></g>`;
    })
    .join("");
  const laneCursor = {};
  const relationLanes = new Map();
  version.relations.forEach((relation) => {
    if (["S", "A", "M"].includes(relation.type)) {
      relation.sourceIds.forEach((sourceId) => {
        const key = pairKey([sourceId, relation.targetId]);
        const index = laneCursor[key] || 0;
        laneCursor[key] = index + 1;
        relationLanes.set(`${relation.id}:${sourceId}`, index);
      });
    } else {
      const key = pairKey(relation.sourceIds);
      const index = laneCursor[key] || 0;
      laneCursor[key] = index + 1;
      relationLanes.set(relation.id, index);
    }
  });
  const edges = version.relations
    .map((relation) => {
      const sourceEntries = relation.sourceIds
        .map((id) => ({ id, pos: version.nodePositions[id] }))
        .filter((entry) => entry.pos)
        .map((entry) => ({ id: entry.id, point: point(entry.pos) }));
      const sources = sourceEntries.map((entry) => entry.point);
      if (!sources.length) return "";
      if (relation.type === "S") {
        const target = version.nodePositions[relation.targetId] ? point(version.nodePositions[relation.targetId]) : null;
        if (!target) return "";
        return sourceEntries
          .map(({ id, point: source }) => {
            const index = relationLanes.get(`${relation.id}:${id}`) || 0;
            const edge = trimLine(source, target);
            const curved = curve(edge.start, edge.end, "#146e62", "svg-arrow-green", "", laneOffset(index));
            return `${curved.markup}${circle(curved.middle, 9, "#146e62", "#146e62")}`;
          })
          .join("");
      }
      if (relation.type === "A") {
        const target = version.nodePositions[relation.targetId] ? point(version.nodePositions[relation.targetId]) : null;
        if (!target) return "";
        const edge = trimLine(sources[0], target);
        const index = relationLanes.get(`${relation.id}:${relation.sourceIds[0]}`) || 0;
        const curved = curve(edge.start, edge.end, "#51636c", "svg-arrow-slate", "", laneOffset(index));
        return `${curved.markup}${circle(curved.middle, 9, "#ffffff", "#51636c")}`;
      }
      if (relation.type === "M") {
        const target = version.nodePositions[relation.targetId] ? point(version.nodePositions[relation.targetId]) : null;
        if (!target) return "";
        const index = relationLanes.get(`${relation.id}:${relation.sourceIds[0]}`) || 0;
        const edge = trimLine(sources[0], target);
        const curved = curve(edge.start, edge.end, "#a55a0c", "svg-arrow-amber", "", laneOffset(index));
        return `${curved.markup}${circle(curved.middle, 12, "#ffffff", "#a55a0c")}${text(curved.middle, "⊕", "#a55a0c", 17)}`;
      }
      const index = relationLanes.get(relation.id) || 0;
      if (sources.length === 2) {
        const edge = trimLine(sources[0], sources[1], 34, 34);
        const curved = curve(edge.start, edge.end, "#694997", "", "8 6", laneOffset(index));
        if (relation.type === "J") {
          return `${curved.markup}${circle(curved.middle, 12, "#ffffff", "#694997")}${text(curved.middle, "⊕", "#694997", 17)}`;
        }
        const orders = relation.sourceIds
          .map((id) => version.propositions.find((prop) => prop.id === id)?.order)
          .filter(Boolean)
          .join("/");
        const rectWidth = Math.max(40, orders.length * 7 + 14);
        return `${curved.markup}<rect x="${curved.middle.x - rectWidth / 2}" y="${curved.middle.y - 11}" width="${rectWidth}" height="22" rx="3" fill="#ffffff" stroke="#694997" stroke-width="2"/>${text(curved.middle, orders || "/", "#694997", 10)}`;
      }
      let hub = {
        x: sources.reduce((sum, item) => sum + item.x, 0) / sources.length,
        y: sources.reduce((sum, item) => sum + item.y, 0) / sources.length,
      };
      if (index && sources.length >= 2) {
        hub = offsetPoint(sources[0], sources[sources.length - 1], 0.5, laneOffset(index));
      } else if (index) {
        hub = { x: hub.x, y: hub.y + laneOffset(index) };
      }
      const spokes = sources
        .map((source) => {
          const edge = trimLine(source, hub, 34, 15);
          return line(edge.start, edge.end, "#694997", "", "8 6");
        })
        .join("");
      if (relation.type === "J") {
        return `${spokes}${circle(hub, 12, "#ffffff", "#694997")}${text(hub, "⊕", "#694997", 17)}`;
      }
      const orders = relation.sourceIds
        .map((id) => version.propositions.find((prop) => prop.id === id)?.order)
        .filter(Boolean)
        .join("/");
      const rectWidth = Math.max(40, orders.length * 7 + 14);
      return `${spokes}<rect x="${hub.x - rectWidth / 2}" y="${hub.y - 11}" width="${rectWidth}" height="22" rx="3" fill="#ffffff" stroke="#694997" stroke-width="2"/>${text(hub, orders || "/", "#694997", 10)}`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><marker id="svg-arrow-green" markerWidth="11" markerHeight="11" refX="9.5" refY="5.5" orient="auto"><path d="M0,0 L11,5.5 L0,11 z" fill="#146e62"/></marker><marker id="svg-arrow-slate" markerWidth="11" markerHeight="11" refX="9.5" refY="5.5" orient="auto"><path d="M0,0 L11,5.5 L0,11 z" fill="#51636c"/></marker><marker id="svg-arrow-amber" markerWidth="11" markerHeight="11" refX="9.5" refY="5.5" orient="auto"><path d="M0,0 L11,5.5 L0,11 z" fill="#a55a0c"/></marker></defs><rect width="100%" height="100%" fill="#fbfcfc"/>${edges}${nodes}</svg>`;
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function submitPropositions() {
  const context = annotationContext();
  if (!context || context.isStudent || context.isTeacherStandard) return;
  const pending = context.version.propositions.filter((prop) => !prop.primary).length;
  if (!context.version.propositions.length) {
    showToast("尚无命题", "请先从原文中选择文本创建命题。", "warning");
    return;
  }
  if (pending) {
    showToast("仍有待标注命题", `还有 ${pending} 个命题没有标签，暂时不能进入命题裁定。`, "warning");
    return;
  }
  context.version.propositionSubmitted = true;
  context.version.propositionSubmittedAt = new Date().toISOString();
  saveState();
  if (propositionAnnotationsReady()) {
    state.task.stage = "proposition-resolve";
    state.ui.identity = `adjudicator:${state.task.adjudicatorId}`;
    runtime.modalData = { activeConflictId: null };
    saveState();
    render();
    showToast("命题标注已完成", "已切换到裁定者，开始确定最终命题集合。");
    return;
  }
  render();
  showToast("命题已提交", "等待其他标注员完成命题标注。");
}

function submitRelations() {
  const context = annotationContext();
  if (!context || context.isStudent || context.isTeacherStandard) return;
  if (!context.version.relations.length && !window.confirm("当前没有建立任何关系，确认提交吗？")) return;
  context.version.relationSubmitted = true;
  context.version.relationSubmittedAt = new Date().toISOString();
  saveState();
  if (relationAnnotationsReady()) {
    state.task.stage = "relation-resolve";
    state.ui.identity = `adjudicator:${state.task.adjudicatorId}`;
    runtime.modalData = { activeConflictId: null };
    saveState();
    render();
    showToast("关系标注已完成", "已切换到裁定者，开始确定最终关系版本。");
    return;
  }
  render();
  showToast("关系已提交", "等待其他标注员完成关系标注。");
}

function submitAnnotation() {
  const context = annotationContext();
  if (!context || context.isStudent || context.isTeacherStandard) return;
  const pending = context.version.propositions.filter((prop) => !prop.primary).length;
  if (!context.version.propositions.length) {
    showToast("尚无命题", "请先在原文中选择文本创建命题。", "warning");
    return;
  }
  if (pending && !window.confirm(`仍有 ${pending} 个命题未标注标签。确认提交草稿吗？`)) return;
  context.version.submitted = true;
  context.version.submittedAt = new Date().toISOString();
  saveState();
  if (taskAnnotationsReady()) {
    state.task.stage = "resolve";
    state.task.status = "resolving";
    state.ui.identity = `adjudicator:${state.task.adjudicatorId}`;
    runtime.modalData = { activeConflictId: null };
    saveState();
    render();
    showToast("全部标注已完成", "已切换到裁定者，进入多版本人工比对。");
    return;
  }
  render();
  showToast("标注已提交", pending ? "版本已保存，其他人员或待标注项仍未完成。" : "版本已保存，等待同组其他标注员提交。", pending ? "warning" : "success");
}

function submitTeacherStandard() {
  const context = annotationContext();
  const exercise = context?.exercise;
  if (!context?.isTeacherStandard || !exercise) return;
  const pending = context.version.propositions.filter((prop) => !prop.primary).length;
  if (!context.version.propositions.length) {
    showToast("标准答案为空", "请先至少创建一个命题。", "warning");
    return;
  }
  if (pending) {
    showToast("标准答案尚未完成", "请为全部命题补充标签后再发布。", "warning");
    return;
  }
  context.version.submitted = true;
  context.version.submittedAt = new Date().toISOString();
  exercise.standardVersionId = "";
  exercise.comparison = null;
  runtime.modalData = { ...runtime.modalData, teacherWorkspace: false };
  saveState();
  render();
  showToast("标准答案已保存", "教师可以继续编辑说明，然后发布练习。");
}

function submitStudent() {
  const exercise = activeExercise();
  const submission = exercise?.studentSubmission;
  if (!exercise || !submission) return;
  if (!submission.propositions.length) {
    showToast("尚无命题", "请先完成至少一个命题后再提交。", "warning");
    return;
  }
  const pending = submission.propositions.filter((prop) => !prop.primary).length;
  if (pending) {
    showToast("仍有待标注命题", "请为全部命题补充标签后再提交对照。", "warning");
    return;
  }
  submission.submitted = true;
  submission.submittedAt = new Date().toISOString();
  exercise.comparison = buildComparison(exercise);
  runtime.modalData = { ...runtime.modalData, studentWorkspace: false };
  saveState();
  render();
  showToast("练习已提交", "已生成命题、标签与关系对照。");
}

function buildComparison(exercise) {
  const standard = getExerciseStandard(exercise) || submittedVersions(exercise.docId)[0];
  if (!standard) {
    return { rows: [], matched: 0, missing: 0, extra: 0, relationDiff: 0, overall: "review" };
  }
  const student = exercise.studentSubmission;
  const used = new Set();
  const rows = [];
  standard.propositions.forEach((std) => {
    let match = student.propositions.find((prop) => !used.has(prop.id) && prop.text.replace(/\s+/g, "") === std.text.replace(/\s+/g, ""));
    if (!match) {
      match = student.propositions
        .filter((prop) => !used.has(prop.id))
        .sort((a, b) => overlapScore(std, b) - overlapScore(std, a))
        .find((prop) => overlapScore(std, prop) > 0.35);
    }
    if (match) used.add(match.id);
    const sameTag = match && match.primary === std.primary && (match.secondary || "") === (std.secondary || "");
    rows.push({
      status: !match ? "遗漏" : sameTag ? "匹配" : "标签不同",
      standard: std.text,
      standardTag: `${std.primary || "待标注"} · ${propTagName(std)}`,
      student: match?.text || "",
      studentTag: match ? `${match.primary || "待标注"} · ${propTagName(match)}` : "",
    });
  });
  student.propositions.filter((prop) => !used.has(prop.id)).forEach((prop) => {
    rows.push({ status: "新增", standard: "", standardTag: "教师未标记", student: prop.text, studentTag: `${prop.primary} · ${propTagName(prop)}` });
  });
  const relationDiff = Math.abs(standard.relations.length - student.relations.length) + countRelationMismatch(standard, student);
  const matched = rows.filter((row) => row.status === "匹配").length;
  const missing = rows.filter((row) => row.status === "遗漏").length;
  const extra = rows.filter((row) => row.status === "新增").length;
  const score = standard.propositions.length ? matched / standard.propositions.length : 1;
  return { rows, matched, missing, extra, relationDiff, overall: score >= 0.85 && relationDiff === 0 ? "excellent" : score >= 0.65 ? "good" : "review" };
}

function overlapScore(a, b) {
  const overlap = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
  return overlap / Math.max(1, Math.min(a.end - a.start, b.end - b.start));
}

function countRelationMismatch(a, b) {
  const shape = (version) =>
    version.relations.map((relation) => {
      const sources = relation.sourceIds.map((id) => version.propositions.find((prop) => prop.id === id)?.order).sort().join(",");
      const target = version.propositions.find((prop) => prop.id === relation.targetId)?.order || "";
      return `${relation.type}:${sources}->${target}`;
    });
  const left = new Set(shape(a));
  const right = new Set(shape(b));
  return Array.from(left).filter((item) => !right.has(item)).length + Array.from(right).filter((item) => !left.has(item)).length;
}

function handleDocumentInput(input) {
  const type = input.dataset.input;
  if (type === "identity") {
    state.ui.identity = input.value;
    const identity = getIdentity();
    state.ui.mode = ["teacher", "student"].includes(identity.role) ? "teaching" : "workflow";
    if (identity.role === "annotator" && state.ui.mode === "workflow") {
      state.ui.selectedPropId = "";
      state.ui.relationSources = [];
    }
    saveState();
    render();
    return;
  }
  if (type === "document-search" || type === "case-filter") {
    filterDocumentRows();
    return;
  }
  if (type === "active-doc") {
    state.ui.selectedDocId = input.value;
    state.ui.selectedPropId = "";
    state.ui.relationSources = [];
    saveState();
    render();
    return;
  }
  if (type === "export-name") return;
  if (["export-option"].includes(type)) {
    input.closest(".export-option")?.classList.toggle("is-selected", input.checked);
    return;
  }
  if (type === "secondary-tag") {
    const context = annotationContext();
    const prop = context?.version.propositions.find((item) => item.id === state.ui.selectedPropId);
    if (prop) {
      pushHistory(context.version);
      prop.secondary = input.value;
      prop.status = prop.primary ? "labeled" : "pending";
      saveState();
      render();
    }
    return;
  }
  if (type === "range-start" || type === "range-end") {
    const context = annotationContext();
    const prop = context?.version.propositions.find((item) => item.id === state.ui.selectedPropId);
    if (prop && input.value !== "") {
      pushHistory(context.version);
      prop[type === "range-start" ? "start" : "end"] = Number(input.value);
      if (prop.start > prop.end) [prop.start, prop.end] = [prop.end, prop.start];
      prop.text = context.doc.sourceText.slice(prop.start, prop.end);
      renumber(context.version);
      saveState();
      render();
    }
    return;
  }
  if (type === "relation-source") {
    return;
  }
  if (type === "guide-file") {
    const file = input.files?.[0];
    if (file) {
      runtime.guideDraft.source = file.name;
      renderModal();
      showToast("已选择指南文件", "原型将载入现有结构作为模拟解析预览。");
    }
    return;
  }
  if (type === "guide-meta") {
    runtime.guideDraft[input.dataset.field] = input.value;
    return;
  }
  if (type === "guide-row") {
    const section = input.dataset.section === "primary" ? "primaries" : "secondaries";
    const row = runtime.guideDraft[section].find((item) => item.id === input.dataset.id);
    if (row) row[input.dataset.field] = input.value;
    return;
  }
  if (type === "resolution-primary") {
    const item = state.resolutions.find((resolution) => resolution.id === runtime.modalData?.activeConflictId);
    if (item) {
      const draft = getResolutionDraft(item);
      draft.mode = "edit";
      draft.primary = input.value;
      if (input.value !== "GM") draft.secondary = "";
      render();
    }
    return;
  }
  if (type === "resolution-secondary" || type === "resolution-note" || type === "resolution-relation-type") {
    const item = state.resolutions.find((resolution) => resolution.id === runtime.modalData?.activeConflictId);
    if (item) {
      const draft = getResolutionDraft(item);
      draft.mode = "edit";
      if (type === "resolution-secondary") draft.secondary = input.value;
      if (type === "resolution-note") draft.note = input.value;
      if (type === "resolution-relation-type") draft.relationType = input.value;
      if (type !== "resolution-note") render();
    }
    return;
  }
  if (["document-name", "document-type", "document-start", "document-end", "document-text"].includes(type)) {
    runtime.modalData ??= {};
    runtime.modalData[type] = input.value;
    return;
  }
  if (type === "upload-file") {
    const file = input.files?.[0];
    if (file) {
      runtime.upload.fileName = file.name;
      runtime.upload.name = file.name.replace(/\.[^.]+$/, "");
      runtime.upload.type = file.name.split(".").pop()?.toUpperCase() || "TXT";
      renderModal();
    }
    return;
  }
  if (type === "upload-name" || type === "upload-text" || type === "upload-type" || type === "upload-extraction") {
    runtime.upload ??= {};
    runtime.upload[type.replace("upload-", "")] = input.value;
    return;
  }
  if (type === "exercise-doc") {
    const exercise = activeExercise();
    if (!exercise) return;
    exercise.docId = input.value;
    exercise.standardVersionId = "";
    exercise.standardAnswer = null;
    exercise.studentSubmission = null;
    exercise.comparison = null;
    saveState();
    render();
    return;
  }
  if (type === "exercise-standard") {
    const exercise = activeExercise();
    if (!exercise) return;
    exercise.standardVersionId = input.value;
    if (input.value) {
      const source = state.annotations.find((version) => version.id === input.value);
      if (source) {
        exercise.standardAnswer = {
          ...clone(source),
          id: uid("standard"),
          userId: getIdentity().id,
          submitted: true,
          submittedAt: new Date().toISOString(),
        };
      }
    } else {
      exercise.standardAnswer = null;
    }
    exercise.comparison = null;
    saveState();
    render();
    return;
  }
  if (type === "exercise-title" || type === "exercise-note" || type === "exercise-published") {
    const exercise = activeExercise();
    if (!exercise) return;
    exercise[type.replace("exercise-", "")] = type === "exercise-published" ? input.value === "true" : input.value;
    saveState();
    return;
  }
  if (type === "personnel-name") {
    const draft = runtime.modalData?.personnelDraft;
    if (!draft) return;
    draft.name = input.value;
    draft.avatar = input.value.trim().slice(0, 1) || "人";
    return;
  }
  if (type === "personnel-color") {
    if (runtime.modalData?.personnelDraft) runtime.modalData.personnelDraft.color = input.value;
    return;
  }
  if (type === "personnel-role") {
    const draft = runtime.modalData?.personnelDraft;
    if (!draft) return;
    draft.roles = $$('[data-input="personnel-role"]:checked').map((item) => item.value);
    return;
  }
}

function filterDocumentRows() {
  const search = $('[data-input="document-search"]')?.value.trim().toLowerCase() || "";
  const filter = $('[data-input="case-filter"]')?.value || "all";
  $$("[data-document-row]").forEach((row) => {
    const matchesSearch = row.dataset.search.includes(search);
    const matchesFilter = filter === "all" || row.dataset.type === filter;
    row.classList.toggle("is-hidden", !(matchesSearch && matchesFilter));
  });
}

function getResolutionDraft(item) {
  if (!runtime.resolutionDrafts[item.id]) {
    runtime.resolutionDrafts[item.id] = {
      mode: item.draftMode || "adopt",
      versionId: item.draftVersionId,
      primary: item.finalPrimary || "",
      secondary: item.finalSecondary || "",
      relationType: item.finalRelationType || "",
      note: item.note || "",
    };
  }
  return runtime.resolutionDrafts[item.id];
}

function resolveConsistent(phase = "") {
  let count = 0;
  state.resolutions.forEach((item) => {
    if (phase && item.phase !== phase) return;
    if (item.status === "auto") {
      item.status = "resolved";
      item.note ||= "各版本完全一致，自动进入最终版本。";
      count += 1;
    }
  });
  saveState();
  render();
  showToast(count ? "一致项已通过" : "暂无可批量通过条目", count ? `${count} 个条目已写入最终版本。` : "仍存在不同版本，需要人工裁定。", count ? "success" : "warning");
}

function handleDocumentChange(input) {
  if (input.dataset.input === "upload-file") handleDocumentInput(input);
  if (input.dataset.input === "guide-file") handleDocumentInput(input);
  if (input.dataset.input === "relation-source") {
    state.ui.relationSources = $$('[data-input="relation-source"]:checked').map((item) => item.value);
    saveState();
    render();
  }
}

function showSelectionToolbar(selection) {
  $(".selection-toolbar")?.remove();
  const toolbar = document.createElement("div");
  toolbar.className = "selection-toolbar";
  toolbar.style.left = `${Math.min(window.innerWidth - 130, selection.x)}px`;
  toolbar.style.top = `${Math.max(8, selection.y - 44)}px`;
  toolbar.innerHTML = `<button type="button" data-action="create-prop">创建命题</button><button type="button" data-action="cancel-prop" style="background:var(--slate)">取消</button>`;
  document.body.appendChild(toolbar);
}

function captureSelection() {
  if (runtime.annotationPhase === "relations") return;
  const source = $("[data-source-text]");
  if (!source) return;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (!source.contains(range.commonAncestorContainer)) return;
  const startRange = range.cloneRange();
  startRange.selectNodeContents(source);
  startRange.setEnd(range.startContainer, range.startOffset);
  const start = startRange.toString().length;
  const text = range.toString();
  if (!text.trim()) return;
  const context = annotationContext();
  if (!context) return;
  const end = start + text.length;
  const overlap = context.version.propositions.find((prop) => start < prop.end && end > prop.start);
  if (overlap) {
    showToast("范围与已有命题重叠", `与命题 ${overlap.order} 重叠，请调整后重新选择。`, "warning");
    selection.removeAllRanges();
    return;
  }
  const rect = range.getBoundingClientRect();
  runtime.selection = { start, end, text, x: rect.left, y: rect.top };
  showSelectionToolbar(runtime.selection);
}

function applyPaneWidths(container, left, middle, right, persist = false) {
  const total = Math.max(1, left + middle + right);
  const ratios = {
    left: Number(((left / total) * 10).toFixed(4)),
    middle: Number(((middle / total) * 10).toFixed(4)),
    right: Number(((right / total) * 10).toFixed(4)),
  };
  container.style.setProperty("--pane-left", `${ratios.left}fr`);
  container.style.setProperty("--pane-middle", `${ratios.middle}fr`);
  container.style.setProperty("--pane-right", `${ratios.right}fr`);
  if (persist) {
    state.ui.paneRatios = ratios;
    saveState();
  }
}

function resizePanesBy(divider, delta, persist = false) {
  const container = $(".annotation-workspace");
  if (!container) return;
  const leftPane = $('[data-pane="left"]', container);
  const middlePane = $('[data-pane="middle"]', container);
  const rightPane = $('[data-pane="right"]', container);
  if (!leftPane || !middlePane || !rightPane) return;
  let left = leftPane.getBoundingClientRect().width;
  let middle = middlePane.getBoundingClientRect().width;
  let right = rightPane.getBoundingClientRect().width;
  if (divider === "left") {
    const combined = left + middle;
    left = Math.max(300, Math.min(combined - 280, left + delta));
    middle = combined - left;
  } else {
    const combined = middle + right;
    middle = Math.max(280, Math.min(combined - 300, middle + delta));
    right = combined - middle;
  }
  applyPaneWidths(container, left, middle, right, persist);
}

function handlePointerDown(event) {
  const resizer = event.target.closest("[data-pane-resizer]");
  if (resizer) {
    event.preventDefault();
    const container = resizer.closest(".annotation-workspace");
    const leftPane = $('[data-pane="left"]', container);
    const middlePane = $('[data-pane="middle"]', container);
    const rightPane = $('[data-pane="right"]', container);
    runtime.paneResize = {
      divider: resizer.dataset.paneResizer,
      startX: event.clientX,
      left: leftPane.getBoundingClientRect().width,
      middle: middlePane.getBoundingClientRect().width,
      right: rightPane.getBoundingClientRect().width,
      container,
    };
    document.body.classList.add("is-resizing");
    resizer.setPointerCapture?.(event.pointerId);
    return;
  }
  const handle = event.target.closest("[data-link-handle]");
  if (handle) {
    event.preventDefault();
    event.stopPropagation();
    runtime.linkDrag = { sourceId: handle.dataset.linkHandle };
    return;
  }
  const node = event.target.closest(".graph-node");
  if (!node) return;
  if (event.target.closest("button")) return;
  const context = annotationContext();
  if (!context) return;
  const canvas = $("[data-graph-canvas]");
  const canvasRect = canvas.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  runtime.linkDrag = {
    dragNode: node.dataset.node,
    startX: event.clientX,
    startY: event.clientY,
    startLeft: nodeRect.left - canvasRect.left,
    startTop: nodeRect.top - canvasRect.top,
    moved: false,
  };
  node.setPointerCapture?.(event.pointerId);
}

function handlePointerMove(event) {
  if (runtime.paneResize) {
    const resize = runtime.paneResize;
    const delta = event.clientX - resize.startX;
    let left = resize.left;
    let middle = resize.middle;
    let right = resize.right;
    if (resize.divider === "left") {
      const combined = left + middle;
      left = Math.max(300, Math.min(combined - 280, resize.left + delta));
      middle = combined - left;
    } else {
      const combined = middle + right;
      middle = Math.max(280, Math.min(combined - 300, resize.middle + delta));
      right = combined - middle;
    }
    applyPaneWidths(resize.container, left, middle, right);
    return;
  }
  if (!runtime.linkDrag) return;
  const context = annotationContext();
  if (!context) return;
  if (runtime.linkDrag.dragNode) {
    const canvas = $("[data-graph-canvas]");
    const node = $(`[data-node="${runtime.linkDrag.dragNode}"]`);
    if (!canvas || !node) return;
    const canvasRect = canvas.getBoundingClientRect();
    const nextLeft = runtime.linkDrag.startLeft + event.clientX - runtime.linkDrag.startX;
    const nextTop = runtime.linkDrag.startTop + event.clientY - runtime.linkDrag.startY;
    runtime.linkDrag.moved = true;
    const x = Math.max(5, Math.min(95, (nextLeft / canvasRect.width) * 100));
    const y = Math.max(5, Math.min(95, (nextTop / canvasRect.height) * 100));
    context.version.nodePositions[runtime.linkDrag.dragNode] = { x, y };
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    updateGraphEdges();
    return;
  }
  if (runtime.linkDrag.sourceId) {
    const layer = $("[data-edge-layer]");
    const canvas = $("[data-graph-canvas]");
    if (!layer || !canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const sourceNode = $(`[data-node="${runtime.linkDrag.sourceId}"]`);
    if (!sourceNode) return;
    const sourceRect = sourceNode.getBoundingClientRect();
    let temp = $(".temp-link", layer);
    if (!temp) {
      temp = document.createElementNS("http://www.w3.org/2000/svg", "line");
      temp.classList.add("temp-link");
      temp.setAttribute("stroke", "#146e62");
      temp.setAttribute("stroke-width", "1.5");
      temp.setAttribute("stroke-dasharray", "4 3");
      layer.appendChild(temp);
    }
    temp.setAttribute("x1", String(((sourceRect.left + sourceRect.width / 2 - canvasRect.left) / canvasRect.width) * 100));
    temp.setAttribute("y1", String(((sourceRect.top + sourceRect.height / 2 - canvasRect.top) / canvasRect.height) * 100));
    temp.setAttribute("x2", String(((event.clientX - canvasRect.left) / canvasRect.width) * 100));
    temp.setAttribute("y2", String(((event.clientY - canvasRect.top) / canvasRect.height) * 100));
  }
}

function handlePointerUp(event) {
  if (runtime.paneResize) {
    const resize = runtime.paneResize;
    const delta = event.clientX - resize.startX;
    let left = resize.left;
    let middle = resize.middle;
    let right = resize.right;
    if (resize.divider === "left") {
      const combined = left + middle;
      left = Math.max(300, Math.min(combined - 280, resize.left + delta));
      middle = combined - left;
    } else {
      const combined = middle + right;
      middle = Math.max(280, Math.min(combined - 300, resize.middle + delta));
      right = combined - middle;
    }
    applyPaneWidths(resize.container, left, middle, right, true);
    runtime.paneResize = null;
    document.body.classList.remove("is-resizing");
    return;
  }
  const drag = runtime.linkDrag;
  runtime.linkDrag = null;
  if (!drag) return;
  const context = annotationContext();
  if (!context) return;
  if (drag.dragNode) {
    if (drag.moved) saveState();
    return;
  }
  $(".temp-link")?.remove();
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".graph-node");
  if (!target || target.dataset.node === drag.sourceId) {
    updateGraphEdges();
    return;
  }
  const type = state.ui.selectedRelationType;
  if (!["S", "A", "M"].includes(type)) {
    showToast("请使用多选面板", "组合和同一关系需选择多个命题，请在中间面板创建。", "warning");
    updateGraphEdges();
    return;
  }
  const relation = {
    id: uid("rel"),
    type,
    sourceIds: [drag.sourceId],
    targetId: target.dataset.node,
    reason: "通过论证图拖动建立。",
  };
  if (!validateRelation(relation, context.version)) return;
  pushHistory(context.version);
  context.version.relations.push(relation);
  saveState();
  render();
  showToast("关系已建立", `${formatFormula(relation, context.version)} 已加入论证图。`);
}

function handleClick(event) {
  const actionEl = event.target.closest("[data-action]");
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  if (action === "backdrop" && event.target !== actionEl) return;
  if (action === "reset") resetState();
  if (action === "set-mode") {
    state.ui.mode = actionEl.dataset.mode;
    saveState();
    render();
  }
  if (action === "open-guide") openModal("guide");
  if (action === "close-modal" || action === "backdrop") closeModal();
  if (action === "open-upload") openModal("upload");
  if (action === "open-assignment") openModal("assignment", { docId: actionEl.dataset.docId });
  if (action === "open-personnel") openModal("personnel", { userId: actionEl.dataset.userId || "" });
  if (action === "toggle-personnel-list") {
    state.ui.personnelExpanded = !state.ui.personnelExpanded;
    saveState();
    render();
  }
  if (action === "open-document") openModal("document", { docId: actionEl.dataset.docId });
  if (action === "confirm-upload") confirmUpload();
  if (action === "save-assignment") saveAssignment(actionEl.dataset.docId);
  if (action === "save-personnel") savePersonnel();
  if (action === "delete-personnel") deletePersonnel(actionEl.dataset.userId);
  if (action === "save-document") saveDocument(actionEl.dataset.docId);
  if (action === "save-guide") saveGuide();
  if (action === "add-guide-row") addGuideRow(actionEl.dataset.section);
  if (action === "delete-guide-row") deleteGuideRow(actionEl.dataset.section, actionEl.dataset.id);
  if (action === "move-guide-row") moveGuideRow(actionEl.dataset.section, actionEl.dataset.id, Number(actionEl.dataset.direction));
  if (action === "publish-task") publishTask();
  if (action === "source-tab") {
    state.ui.sourceTab = actionEl.dataset.tab;
    saveState();
    render();
  }
  if (action === "select-prop") selectProp(actionEl.dataset.propId);
  if (action === "set-label") setPrimaryTag(actionEl.dataset.primary);
  if (action === "delete-prop") deleteProp();
  if (action === "set-relation-type") {
    state.ui.selectedRelationType = actionEl.dataset.relation;
    state.ui.relationSources = [];
    saveState();
    render();
  }
  if (action === "add-relation") addRelation();
  if (action === "delete-relation") deleteRelation(actionEl.dataset.relationId);
  if (action === "undo") undo();
  if (action === "redo") redo();
  if (action === "zoom-in" || action === "zoom-out") {
    state.ui.graphZoom = Math.max(0.7, Math.min(1.4, (state.ui.graphZoom || 1) + (action === "zoom-in" ? 0.1 : -0.1)));
    saveState();
    render();
  }
  if (action === "fit-graph") {
    state.ui.graphZoom = 1;
    saveState();
    render();
  }
  if (action === "auto-layout") {
    const context = annotationContext();
    if (context) {
      context.version.nodePositions = {};
      ensureNodePositions(context.version);
      saveState();
      render();
      showToast("布局已刷新", "节点已按样例布局重新排列。");
    }
  }
  if (action === "save-draft") {
    saveState();
    showToast("草稿已保存", "当前标注已写入浏览器本地状态。");
  }
  if (action === "submit-annotation") submitAnnotation();
  if (action === "submit-propositions") submitPropositions();
  if (action === "submit-relations") submitRelations();
  if (action === "submit-teacher-standard") submitTeacherStandard();
  if (action === "submit-student") submitStudent();
  if (action === "select-conflict") {
    runtime.modalData = { ...runtime.modalData, activeConflictId: actionEl.dataset.conflictId };
    render();
  }
  if (action === "choose-version") chooseConflictVersion(actionEl.dataset.conflictId, actionEl.dataset.versionId);
  if (action === "reannotate") reannotateConflict(actionEl.dataset.conflictId);
  if (action === "save-resolution") saveResolution(actionEl.dataset.conflictId);
  if (action === "accept-consistent") resolveConsistent(actionEl.dataset.phase || "");
  if (action === "lock-final") lockFinal();
  if (action === "lock-propositions") lockPropositionFinal();
  if (action === "lock-relations") lockRelationFinal();
  if (action === "generate-export") generateExport();
  if (action === "view-json") openModal("json");
  if (action === "select-exercise") {
    state.ui.selectedExerciseId = actionEl.dataset.exerciseId;
    runtime.modalData = { ...runtime.modalData, studentWorkspace: false, teacherWorkspace: false };
    saveState();
    render();
  }
  if (action === "new-exercise") createExercise();
  if (action === "delete-exercise") deleteExercise(actionEl.dataset.exerciseId);
  if (action === "edit-standard") {
    state.ui.selectedExerciseId = actionEl.dataset.exerciseId;
    runtime.modalData = { ...runtime.modalData, teacherWorkspace: true };
    render();
  }
  if (action === "save-exercise") saveExercise(actionEl.dataset.exerciseId);
  if (action === "start-student") {
    state.ui.selectedExerciseId = actionEl.dataset.exerciseId;
    runtime.modalData = { ...runtime.modalData, studentWorkspace: true };
    render();
  }
  if (action === "reopen-student") {
    const exercise = state.teaching.exercises.find((item) => item.id === actionEl.dataset.exerciseId);
    if (exercise?.studentSubmission) {
      exercise.studentSubmission.submitted = false;
      exercise.studentSubmission.submittedAt = null;
      exercise.comparison = null;
      saveState();
      runtime.modalData = { ...runtime.modalData, studentWorkspace: true };
      render();
    }
  }
  if (action === "compare-student") {
    const exercise = state.teaching.exercises.find((item) => item.id === actionEl.dataset.exerciseId);
    if (exercise && !exercise.comparison) exercise.comparison = buildComparison(exercise);
    runtime.modalData = { ...runtime.modalData, studentWorkspace: false };
    saveState();
    render();
  }
  if (action === "create-prop") createPropositionFromSelection();
  if (action === "cancel-prop") cancelSelection();
}

function confirmUpload() {
  const nameInput = $('[data-input="upload-name"]');
  const textInput = $('[data-input="upload-text"]');
  const typeInput = $('[data-input="upload-type"]');
  const extractionInput = $('[data-input="upload-extraction"]');
  const name = nameInput?.value.trim() || runtime.upload?.name || "未命名裁判文书";
  const text = textInput?.value.trim() || DOC_2_TEXT;
  const type = runtime.upload?.type || "TXT";
  const doc = {
    id: uid("doc"),
    name,
    caseType: typeInput?.value || "普通案例",
    type,
    fileName: runtime.upload?.fileName || `${name}.${type.toLowerCase()}`,
    pageCount: Math.max(1, Math.ceil(text.length / 900)),
    sourceText: text,
    reasonStart: 0,
    reasonEnd: text.length,
    extraction: extractionInput?.value || "corrected",
    assignments: [],
  };
  state.documents.push(doc);
  saveState();
  closeModal();
  showToast("文档已加入", "请为该文书分配至少一名标注员后再发布任务。");
}

function savePersonnel() {
  const draft = runtime.modalData?.personnelDraft;
  if (!draft) return;
  const name = draft.name.trim();
  const roles = Array.from(new Set(draft.roles)).filter((role) => ROLE_META[role]);
  if (!name) {
    showToast("姓名为空", "请输入人员姓名。", "warning");
    return;
  }
  if (!roles.length) {
    showToast("未分配职责", "请至少为人员选择一个身份。", "warning");
    return;
  }
  const existing = draft.id ? state.users.find((user) => user.id === draft.id) : null;
  const userId = existing?.id || uid("u");
  const user = existing || { id: userId };
  user.name = name;
  user.avatar = name.slice(0, 1);
  user.color = draft.color;
  user.roles = roles;
  if (!existing) state.users.push(user);

  state.documents.forEach((doc) => {
    if (!roles.includes("annotator")) {
      doc.assignments = doc.assignments.filter((id) => id !== userId);
    }
  });
  if (!roles.includes("adjudicator") && state.task.adjudicatorId === userId) {
    state.task.adjudicatorId = usersForRole("adjudicator").find((item) => item.id !== userId)?.id || "";
  }
  const [currentRole, currentUserId] = state.ui.identity.split(":");
  if (currentUserId === userId && !roles.includes(currentRole)) {
    state.ui.identity = `${roles[0]}:${userId}`;
  }
  if (!USERS.some((item) => item.roles.some((role) => `${role}:${item.id}` === state.ui.identity))) {
    const admin = usersForRole("admin")[0] || USERS[0];
    state.ui.identity = `${admin.roles[0]}:${admin.id}`;
  }
  saveState();
  closeModal();
  showToast(existing ? "人员职责已更新" : "人员已添加", `${name} 当前身份：${roles.map((role) => ROLE_META[role].name).join("、")}。`);
}

function deletePersonnel(userId) {
  const user = state.users.find((item) => item.id === userId);
  if (!user) return;
  if (user.roles.includes("admin") && usersForRole("admin").length <= 1) {
    showToast("无法删除管理员", "任务中至少需要保留一名项目管理员。", "warning");
    return;
  }
  if (user.roles.includes("adjudicator") && state.task.adjudicatorId === userId && usersForRole("adjudicator").length <= 1) {
    showToast("无法删除裁定者", "请先指定另一名主裁定者。", "warning");
    return;
  }
  if (!window.confirm(`确认删除 ${user.name} 及其全部职责和任务分配吗？`)) return;
  state.users = state.users.filter((item) => item.id !== userId);
  USERS = state.users;
  state.documents.forEach((doc) => {
    doc.assignments = doc.assignments.filter((id) => id !== userId);
  });
  if (state.task.adjudicatorId === userId) {
    state.task.adjudicatorId = usersForRole("adjudicator")[0]?.id || "";
  }
  const [currentRole, currentUserId] = state.ui.identity.split(":");
  if (currentUserId === userId || !USERS.some((item) => item.roles.includes(currentRole))) {
    const admin = usersForRole("admin")[0] || USERS[0];
    state.ui.identity = `${admin.roles[0]}:${admin.id}`;
  }
  saveState();
  closeModal();
  render();
  showToast("人员已删除", `${user.name} 已从任务人员中移除。`);
}

function saveAssignment(docId) {
  const doc = getDoc(docId);
  const selected = $$('[data-input="assignment-user"]:checked').map((input) => input.value);
  if (!selected.length) {
    showToast("未选择标注员", "每份文书至少需要一名标注员。", "warning");
    return;
  }
  doc.assignments = selected;
  state.task.adjudicatorId = $('[data-input="assignment-adjudicator"]')?.value || state.task.adjudicatorId;
  saveState();
  closeModal();
  showToast("人员分配已保存", `${doc.name} 已分配给 ${selected.map((id) => getUser(id).name).join("、")}。`);
}

function saveDocument(docId) {
  const doc = getDoc(docId);
  const oldText = doc.sourceText;
  const newText = $('[data-input="document-text"]')?.value || oldText;
  doc.name = $('[data-input="document-name"]')?.value.trim() || doc.name;
  doc.caseType = $('[data-input="document-type"]')?.value || doc.caseType;
  doc.reasonStart = Number($('[data-input="document-start"]')?.value || 0);
  doc.reasonEnd = Number($('[data-input="document-end"]')?.value || newText.length);
  doc.sourceText = newText;
  state.annotations
    .filter((version) => version.docId === doc.id)
    .forEach((version) => {
      version.propositions.forEach((prop) => {
        const start = newText.indexOf(prop.text);
        if (start >= 0) {
          prop.start = start;
          prop.end = start + prop.text.length;
        }
      });
      renumber(version);
    });
  saveState();
  closeModal();
  showToast("文档校正已保存", "命题索引已按原文本重新定位。");
}

function saveGuide() {
  const guide = runtime.guideDraft;
  const codes = [...guide.primaries, ...guide.secondaries].map((item) => item.id.trim());
  if (guide.primaries.some((item) => !item.id.trim() || !item.name.trim())) {
    showToast("指南配置不完整", "一级标签的代码和名称不能为空。", "warning");
    return;
  }
  if (new Set(codes).size !== codes.length) {
    showToast("存在重复代码", "一级和二级标签代码必须唯一。", "warning");
    return;
  }
  state.guide = clone(guide);
  saveState();
  closeModal();
  showToast("指南已保存", `${guide.version} 将成为当前任务使用的标签版本。`);
}

function addGuideRow(section) {
  const key = section === "primary" ? "primaries" : "secondaries";
  runtime.guideDraft[key].push(
    section === "primary"
      ? { id: `T${runtime.guideDraft.primaries.length + 1}`, name: "新标签", description: "填写标签定义" }
      : { id: `GM-${runtime.guideDraft.secondaries.length + 1}`, parentId: "GM", name: "新二级标签", description: "填写标签定义" },
  );
  renderModal();
}

function deleteGuideRow(section, id) {
  const key = section === "primary" ? "primaries" : "secondaries";
  runtime.guideDraft[key] = runtime.guideDraft[key].filter((item) => item.id !== id);
  renderModal();
}

function moveGuideRow(section, id, direction) {
  const key = section === "primary" ? "primaries" : "secondaries";
  const rows = runtime.guideDraft[key];
  const index = rows.findIndex((item) => item.id === id);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= rows.length) return;
  [rows[index], rows[next]] = [rows[next], rows[index]];
  renderModal();
}

function publishTask() {
  if (!state.documents.length) return showToast("没有待标注文档", "请先导入至少一份文书。", "warning");
  const unassigned = state.documents.filter((doc) => !doc.assignments.length);
  if (unassigned.length) return showToast("仍有文书未分配", `请为 ${unassigned.length} 份文书指定标注员。`, "warning");
  if (!state.guide.primaries.length || !state.guide.secondaries.length) return showToast("标签指南不完整", "请补充标签定义后再发布。", "warning");
  state.guide.locked = true;
  state.task.status = "proposition-annotating";
  state.task.stage = "proposition-annotate";
  state.task.publishedAt = new Date().toISOString();
  const firstAnnotator = state.documents.flatMap((doc) => doc.assignments)[0] || "u-lin";
  state.ui.identity = `annotator:${firstAnnotator}`;
  state.ui.selectedDocId = state.documents.find((doc) => doc.assignments.includes(firstAnnotator))?.id || state.documents[0].id;
  saveState();
  render();
  showToast("任务已发布", "指南已锁定，已切换到标注员继续完成任务。");
}

function selectProp(propId) {
  state.ui.selectedPropId = propId;
  state.ui.relationSources = [];
  saveState();
  render();
}

function setPrimaryTag(primary) {
  const context = annotationContext();
  const prop = context?.version.propositions.find((item) => item.id === state.ui.selectedPropId);
  if (!prop) return;
  pushHistory(context.version);
  prop.primary = primary;
  if (primary !== "GM") prop.secondary = "";
  prop.status = primary ? "labeled" : "pending";
  saveState();
  render();
}

function deleteProp() {
  const context = annotationContext();
  if (!context) return;
  pushHistory(context.version);
  context.version.propositions = context.version.propositions.filter((prop) => prop.id !== state.ui.selectedPropId);
  context.version.relations = context.version.relations.filter(
    (relation) => !relation.sourceIds.includes(state.ui.selectedPropId) && relation.targetId !== state.ui.selectedPropId,
  );
  state.ui.selectedPropId = context.version.propositions.sort((a, b) => a.start - b.start)[0]?.id || "";
  renumber(context.version);
  saveState();
  render();
  showToast("命题已删除", "可直接删除后重新创建，编号已自动重排。");
}

function addRelation() {
  const context = annotationContext();
  if (!context) return;
  const type = state.ui.selectedRelationType;
  const sourceIds = state.ui.relationSources;
  const targetId = $('[data-input="relation-target"]')?.value || "";
  if (!sourceIds.length) {
    showToast("未选择起点", "请选择至少一个命题作为关系起点。", "warning");
    return;
  }
  const relation = { id: uid("rel"), type, sourceIds, targetId, reason: "" };
  if (!validateRelation(relation, context.version)) return;
  pushHistory(context.version);
  context.version.relations.push(relation);
  state.ui.relationSources = [];
  saveState();
  render();
  showToast("关系已建立", `${formatFormula(relation, context.version)} 已同步到论证图。`);
}

function validateRelation(relation, version) {
  const { type, sourceIds, targetId } = relation;
  if (type === "S" && (!sourceIds.length || !targetId)) {
    showToast("支持关系不完整", "支持关系需要一个或多个起点和一个终点。", "warning");
    return false;
  }
  if (["A", "M"].includes(type) && (sourceIds.length !== 1 || !targetId)) {
    showToast("关系不完整", `${type} 关系需要一个起点和一个终点。`, "warning");
    return false;
  }
  if (["J", "I"].includes(type) && sourceIds.length < 2) {
    showToast("关系不完整", `${type} 关系至少需要两个命题。`, "warning");
    return false;
  }
  if (targetId && sourceIds.includes(targetId)) {
    showToast("关系无效", "起点和终点不能为同一个命题。", "warning");
    return false;
  }
  const formula = formatFormula(relation, version);
  if (version.relations.some((item) => formatFormula(item, version) === formula)) {
    showToast("关系已存在", "相同的关系结构已经建立。", "warning");
    return false;
  }
  return true;
}

function deleteRelation(relationId) {
  const context = annotationContext();
  if (!context) return;
  pushHistory(context.version);
  context.version.relations = context.version.relations.filter((relation) => relation.id !== relationId);
  saveState();
  render();
}

function createPropositionFromSelection() {
  const context = annotationContext();
  const selection = runtime.selection;
  if (!context || !selection) return;
  const version = context.version;
  const prop = {
    id: uid("prop"),
    start: selection.start,
    end: selection.end,
    text: selection.text.trim(),
    primary: "",
    secondary: "",
    status: "pending",
    order: version.propositions.length + 1,
  };
  const leading = selection.text.length - selection.text.trimStart().length;
  prop.start += leading;
  prop.end = prop.start + prop.text.length;
  pushHistory(version);
  version.propositions.push(prop);
  renumber(version);
  state.ui.selectedPropId = prop.id;
  state.ui.relationSources = [];
  runtime.selection = null;
  cancelSelection(false);
  saveState();
  render();
  showToast(`已创建命题 ${prop.order}`, "可以先保留序号，之后再补充标签。");
}

function cancelSelection(renderAfter = true) {
  runtime.selection = null;
  window.getSelection()?.removeAllRanges();
  $(".selection-toolbar")?.remove();
  if (renderAfter) render();
}

function chooseConflictVersion(conflictId, versionId) {
  const item = state.resolutions.find((resolution) => resolution.id === conflictId);
  if (!item) return;
  const draft = getResolutionDraft(item);
  draft.mode = "adopt";
  draft.versionId = versionId;
  const version = state.annotations.find((annotation) => annotation.id === versionId);
  if (item.kind === "label") {
    const prop = matchProposition(version, item.matchText);
    draft.primary = prop?.primary || "";
    draft.secondary = prop?.secondary || "";
  } else {
    const relation = version.relations[0];
    draft.relationType = relation?.type || "S";
  }
  render();
}

function reannotateConflict(conflictId) {
  const item = state.resolutions.find((resolution) => resolution.id === conflictId);
  if (!item) return;
  const draft = getResolutionDraft(item);
  draft.mode = "edit";
  render();
}

function saveResolution(conflictId) {
  const item = state.resolutions.find((resolution) => resolution.id === conflictId);
  if (!item) return;
  const draft = getResolutionDraft(item);
  if (item.kind === "label") {
    if (!draft.primary) {
      showToast("缺少最终标签", "请选择最终采用的一级标签。", "warning");
      return;
    }
    item.finalPrimary = draft.primary;
    item.finalSecondary = draft.primary === "GM" ? draft.secondary : "";
  } else {
    item.finalRelationType = draft.relationType;
  }
  item.draftMode = draft.mode;
  item.draftVersionId = draft.versionId;
  item.note = draft.note;
  item.status = "resolved";
  item.resolvedAt = new Date().toISOString();
  item.resolvedBy = getIdentity().id;
  saveState();
  const next = state.resolutions.find(
    (resolution) => resolution.phase === item.phase && resolution.status === "pending",
  );
  runtime.modalData = { ...runtime.modalData, activeConflictId: next?.id || item.id };
  render();
  showToast("裁定已保存", "原始版本与裁定意见均已保留。");
}

function createExercise() {
  const doc = state.documents[0];
  if (!doc) {
    showToast("暂无可用于教学的文书", "请先在标注流程中添加裁判文书。", "warning");
    return;
  }
  const source =
    submittedRelationVersions(doc.id)[0] ||
    submittedPropositionVersions(doc.id)[0] ||
    state.annotations.find((version) => version.docId === doc.id && version.propositions.length);
  const exercise = {
    id: uid("exercise"),
    title: "新教学练习",
    docId: doc.id,
    standardVersionId: source?.id || "",
    standardAnswer: source
      ? {
          ...clone(source),
          id: uid("standard"),
          userId: getIdentity().id,
          submitted: true,
          submittedAt: new Date().toISOString(),
        }
      : null,
    note: "",
    published: false,
    studentSubmission: null,
    comparison: null,
  };
  state.teaching.exercises.push(exercise);
  state.ui.selectedExerciseId = exercise.id;
  saveState();
  render();
}

function deleteExercise(exerciseId) {
  const exercise = state.teaching.exercises.find((item) => item.id === exerciseId);
  if (!exercise) return;
  const warning = exercise.studentSubmission?.submitted
    ? `练习“${exercise.title}”已有学生提交结果，删除后相关内容也会一并移除。确认删除吗？`
    : `确认删除练习“${exercise.title}”吗？`;
  if (!window.confirm(warning)) return;
  state.teaching.exercises = state.teaching.exercises.filter(
    (item) => item.id !== exerciseId,
  );
  if (state.ui.selectedExerciseId === exerciseId) {
    state.ui.selectedExerciseId = state.teaching.exercises[0]?.id || "";
  }
  runtime.modalData = { ...runtime.modalData, teacherWorkspace: false };
  saveState();
  render();
  showToast("练习已删除", `“${exercise.title}”已从教学练习中移除。`);
}

function saveExercise(exerciseId) {
  const exercise = state.teaching.exercises.find((item) => item.id === exerciseId);
  if (!exercise) return;
  exercise.title = $('[data-input="exercise-title"]')?.value.trim() || exercise.title;
  exercise.standardVersionId = $('[data-input="exercise-standard"]')?.value || "";
  exercise.published = $('[data-input="exercise-published"]')?.value === "true";
  exercise.note = $('[data-input="exercise-note"]')?.value || "";
  if (!getExerciseStandard(exercise)) {
    const source =
      submittedRelationVersions(exercise.docId)[0] ||
      submittedPropositionVersions(exercise.docId)[0] ||
      state.annotations.find(
        (version) => version.docId === exercise.docId && version.propositions.length,
      );
    if (source) {
      exercise.standardAnswer = {
        ...clone(source),
        id: uid("standard"),
        userId: getIdentity().id,
        submitted: true,
        submittedAt: new Date().toISOString(),
      };
    }
  }
  const standard = getExerciseStandard(exercise);
  const standardReady = Boolean(standard?.propositions?.length && standard.submitted);
  if (exercise.published && !standardReady) {
    exercise.published = false;
    showToast("无法发布练习", "请先编写标准答案，或选择一份已提交的标注版本。", "warning");
    saveState();
    render();
    return;
  }
  exercise.comparison = null;
  saveState();
  render();
  showToast(exercise.published ? "教学练习已发布" : "教学练习已保存", exercise.published ? "学生现在可以从独立入口参与练习。" : "练习当前为草稿状态。");
}

document.addEventListener("click", handleClick);
document.addEventListener("input", (event) => {
  const input = event.target.closest("[data-input]");
  if (input) handleDocumentInput(input);
});
document.addEventListener("change", (event) => {
  const input = event.target.closest("[data-input]");
  if (input) handleDocumentChange(input);
});
document.addEventListener("mouseup", (event) => {
  if (event.target.closest(".selection-toolbar")) return;
  if (event.target.closest("[data-source-text]")) {
    window.setTimeout(captureSelection, 0);
  }
});
document.addEventListener("pointerdown", handlePointerDown);
document.addEventListener("pointermove", handlePointerMove);
document.addEventListener("pointerup", handlePointerUp);
document.addEventListener("keydown", (event) => {
  const resizer = event.target.closest?.("[data-pane-resizer]");
  if (resizer && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    resizePanesBy(
      resizer.dataset.paneResizer,
      event.key === "ArrowRight" ? 24 : -24,
      true,
    );
    return;
  }
  if (event.key === "Escape") {
    closeModal(false);
    cancelSelection(false);
  }
});
window.addEventListener("resize", () => {
  if ($("[data-graph-canvas]")) updateGraphEdges();
});

render();
