// كل التعامل مع Firestore في مكان واحد
// الصفحات تستدعي هذي الدوال بدل ما تكتب أوامر Firestore بنفسها
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  writeBatch,
  runTransaction,
  serverTimestamp,
  Timestamp,
  increment,
  arrayUnion,
  arrayRemove,
  getCountFromServer,
} from "firebase/firestore";
import { createUserWithEmailAndPassword, deleteUser } from "firebase/auth";
import { auth, db } from "./firebase";
import { generateMatches, matchId, nextMatchOf, loserPlacement, roundsCount } from "./bracket";
import { toDate } from "../components/ui";

const withId = (snap) => ({ id: snap.id, ...snap.data() });

/* =========================================================
   الألعاب والرانكات (games / ranks)
   ========================================================= */
let gamesCache = null;

export async function getGames() {
  if (gamesCache) return gamesCache;
  const gamesSnap = await getDocs(collection(db, "games"));
  gamesCache = await Promise.all(
    gamesSnap.docs.map(async (g) => {
      const ranksSnap = await getDocs(collection(db, "games", g.id, "ranks"));
      const ranks = ranksSnap.docs.map(withId).sort((a, b) => a.rankOrder - b.rankOrder);
      return { id: g.id, ...g.data(), ranks };
    }),
  );
  gamesCache.sort((a, b) => a.gameName.localeCompare(b.gameName));
  return gamesCache;
}

// يرجع اسم اللعبة والرانك من أرقامهم
export function describeGame(games, gameId, rankId) {
  const game = games.find((g) => g.id === gameId);
  const rank = game?.ranks.find((r) => r.id === rankId);
  return { gameName: game?.gameName || gameId, rankName: rank?.rankName || rankId, rankOrder: rank?.rankOrder || 0 };
}

/* =========================================================
   الحسابات (users)  FR-P1 / FR-M1 / FR-A8.1
   ========================================================= */
export async function registerAccount({ accountType, username, email, password, teamName, teamLink }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;

  // اسم المستخدم لازم يكون فريد (Unique في جدول 4.5.3)
  const taken = await getDocs(query(collection(db, "users"), where("username", "==", username)));
  if (!taken.empty) {
    await deleteUser(cred.user);
    const err = new Error("username-taken");
    err.code = "username-taken";
    throw err;
  }

  const batch = writeBatch(db);
  const isManager = accountType === "TeamManager";

  batch.set(doc(db, "users", uid), {
    username,
    email,
    role: accountType,
    createdAt: serverTimestamp(),
    ...(isManager && { approvalStatus: "Pending" }),
  });

  if (isManager) {
    // الطلب ينتظر مراجعة الأدمن (FR-A8.1)
    batch.set(doc(collection(db, "managerRequests")), {
      managerId: uid,
      managerName: username,
      teamName,
      teamLink: teamLink || "",
      adminId: null,
      requestDate: serverTimestamp(),
      status: "Pending",
      rejectReason: "",
    });
  } else {
    batch.set(doc(db, "players", uid), {
      gamerTag: username,
      fullName: "",
      city: "",
      age: null,
      bio: "",
      highlightsUrl: "",
      games: [],
      gameKeys: [],
      tournamentIds: [],
      available: true,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return uid;
}

/* =========================================================
   اللاعبين (players + contact)
   ========================================================= */
export async function getPlayer(uid) {
  const snap = await getDoc(doc(db, "players", uid));
  return snap.exists() ? withId(snap) : null;
}

// البحث والفلترة باللعبة والرانك باستخدام gameKeys (FR-M2.2)
// keys مثل ["valorant_immortal", "valorant_ascendant"]
export async function getPlayers(keys = []) {
  let q = collection(db, "players");
  if (keys.length > 0) q = query(q, where("gameKeys", "array-contains-any", keys.slice(0, 30)));
  const snap = await getDocs(q);
  return snap.docs.map(withId);
}

export async function countPlayers() {
  const snap = await getCountFromServer(collection(db, "players"));
  return snap.data().count;
}

// بيانات التواصل: مسموحة بس للاعب نفسه، والأدمن، والمدير المعتمد (Security Rules) FR-M4
export async function getContact(uid) {
  const snap = await getDoc(doc(db, "players", uid, "contact", "info"));
  return snap.exists() ? snap.data() : {};
}

export async function savePlayerProfile(uid, profile, contact) {
  const games = profile.games.filter((g) => g.gameId && g.rankId);
  const batch = writeBatch(db);
  batch.update(doc(db, "players", uid), {
    fullName: profile.fullName.trim(),
    city: profile.city,
    age: profile.age ? Number(profile.age) : null,
    bio: profile.bio.trim(),
    highlightsUrl: profile.highlightsUrl.trim(),
    available: profile.available,
    games,
    gameKeys: games.map((g) => `${g.gameId}_${g.rankId}`),
  });
  batch.set(doc(db, "players", uid, "contact", "info"), {
    discord: contact.discord.trim(),
    x: contact.x.trim(),
    email: contact.email.trim(),
  });
  await batch.commit();
}

// نتائج اللاعب في البطولات (FR-P9) + إحصائياته
export async function getPlayerHistory(player) {
  const ids = player.tournamentIds || [];
  const rows = await Promise.all(
    ids.map(async (tid) => {
      const [tSnap, regSnap, won, asP1, asP2] = await Promise.all([
        getDoc(doc(db, "tournaments", tid)),
        getDoc(doc(db, "tournaments", tid, "registrations", player.id)),
        getDocs(query(collection(db, "tournaments", tid, "matches"), where("winnerId", "==", player.id))),
        getDocs(query(collection(db, "tournaments", tid, "matches"), where("player1Id", "==", player.id))),
        getDocs(query(collection(db, "tournaments", tid, "matches"), where("player2Id", "==", player.id))),
      ]);
      if (!tSnap.exists()) return null;
      const played = [...asP1.docs, ...asP2.docs].map(withId).filter((m) => m.status === "Completed");
      const wins = won.docs.map(withId).filter((m) => m.status === "Completed").length;
      return {
        tournament: withId(tSnap),
        registration: regSnap.exists() ? regSnap.data() : null,
        played: played.length,
        wins,
      };
    }),
  );
  return rows.filter((r) => r && r.registration?.status === "Registered");
}

/* =========================================================
   البطولات (tournaments)
   ========================================================= */

// الحالة الفعلية: لو انتهى موعد التسجيل أو اكتمل العدد تعتبر مغلقة (FR-A3.1)
export function effectiveStatus(t) {
  if (t.status !== "Open") return t.status;
  const deadline = toDate(t.registrationDeadline);
  if ((deadline && deadline < new Date()) || t.registeredCount >= t.maxParticipants) return "Closed";
  return "Open";
}

export async function listTournaments() {
  const snap = await getDocs(query(collection(db, "tournaments"), orderBy("startDate", "desc")));
  return snap.docs.map(withId);
}

export async function getTournament(id) {
  const snap = await getDoc(doc(db, "tournaments", id));
  return snap.exists() ? withId(snap) : null;
}

function tournamentFields(form, games) {
  const game = games.find((g) => g.id === form.gameId);
  return {
    name: form.name.trim(),
    gameId: form.gameId,
    gameName: game?.gameName || "",
    format: "Single Elimination",
    matchFormat: form.matchFormat || "",
    description: form.description.trim(),
    minParticipants: Number(form.minParticipants),
    maxParticipants: Number(form.maxParticipants),
    registrationDeadline: Timestamp.fromDate(new Date(form.registrationDeadline)),
    startDate: Timestamp.fromDate(new Date(`${form.startDate}T00:00`)),
    endDate: Timestamp.fromDate(new Date(`${form.endDate}T23:59`)),
  };
}

// FR-A2
export async function createTournament(form, games, adminId) {
  const ref = await addDoc(collection(db, "tournaments"), {
    ...tournamentFields(form, games),
    adminId,
    status: "Open",
    registeredCount: 0,
    bracketGenerated: false,
    totalRounds: 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// FR-A6
export async function updateTournament(id, form, games) {
  await updateDoc(doc(db, "tournaments", id), tournamentFields(form, games));
}

export async function cancelTournament(id, reason) {
  await updateDoc(doc(db, "tournaments", id), { status: "Cancelled", cancelReason: reason.trim() });
}

/* ---------- التسجيل في البطولات ---------- */

export async function getRegistrations(tournamentId) {
  const snap = await getDocs(
    query(collection(db, "tournaments", tournamentId, "registrations"), where("status", "==", "Registered")),
  );
  return snap.docs.map(withId).sort((a, b) => toDate(a.registrationDate) - toDate(b.registrationDate));
}

export async function getMyRegistration(tournamentId, uid) {
  const snap = await getDoc(doc(db, "tournaments", tournamentId, "registrations", uid));
  return snap.exists() ? snap.data() : null;
}

// FR-P5 — Transaction عشان لو سجّل لاعبين بنفس اللحظة ما يتجاوزون الحد الأقصى
export async function registerForTournament(tournamentId, player, games) {
  const tRef = doc(db, "tournaments", tournamentId);
  const regRef = doc(db, "tournaments", tournamentId, "registrations", player.id);

  await runTransaction(db, async (tx) => {
    const tSnap = await tx.get(tRef);
    const regSnap = await tx.get(regRef);
    const t = tSnap.data();

    if (t.registeredCount >= t.maxParticipants) throw new Error("tournament-full");
    if (effectiveStatus(t) !== "Open") throw new Error("registration-closed");
    if (regSnap.exists() && regSnap.data().status === "Registered") throw new Error("already-registered");

    const myGame = player.games.find((g) => g.gameId === t.gameId);
    if (!myGame) throw new Error("game-not-in-profile");
    const { rankName, rankOrder } = describeGame(games, myGame.gameId, myGame.rankId);

    // رقم المستند = playerId، فما يقدر يسجّل مرتين (4.5.3)
    tx.set(regRef, {
      playerId: player.id,
      gamerTag: player.gamerTag,
      rankName,
      rankOrder,
      registrationDate: serverTimestamp(),
      status: "Registered",
      finalPlacement: null,
    });
    const newCount = t.registeredCount + 1;
    tx.update(tRef, {
      registeredCount: newCount,
      // اكتمل العدد ← يتسكر التسجيل تلقائيًا (FR-A3.1)
      ...(newCount >= t.maxParticipants && { status: "Closed" }),
    });
    tx.update(doc(db, "players", player.id), { tournamentIds: arrayUnion(tournamentId) });
  });
}

// FR-P8 (اللاعب ينسحب)، ونفسها يستخدمها الأدمن لإزالة لاعب
export async function withdrawFromTournament(tournamentId, playerId) {
  const tRef = doc(db, "tournaments", tournamentId);
  const regRef = doc(db, "tournaments", tournamentId, "registrations", playerId);

  await runTransaction(db, async (tx) => {
    const t = (await tx.get(tRef)).data();
    const reg = await tx.get(regRef);
    if (t.bracketGenerated || ["In Progress", "Completed", "Cancelled"].includes(t.status)) {
      throw new Error("registration-closed");
    }
    if (!reg.exists() || reg.data().status !== "Registered") return;
    tx.update(regRef, { status: "Withdrawn" });
    tx.update(tRef, { registeredCount: increment(-1) });
    tx.update(doc(db, "players", playerId), { tournamentIds: arrayRemove(tournamentId) });
  });
}

// FR-A3.2
export async function closeRegistration(tournamentId) {
  await updateDoc(doc(db, "tournaments", tournamentId), { status: "Closed" });
}

/* ---------- البراكت والمباريات ---------- */

export async function getMatches(tournamentId) {
  const snap = await getDocs(collection(db, "tournaments", tournamentId, "matches"));
  return snap.docs.map(withId).sort((a, b) => a.roundNumber - b.roundNumber || a.matchNumber - b.matchNumber);
}

// FR-A4.1 + FR-A4.2: يتولد البراكت بعد إغلاق التسجيل
export async function generateBracket(tournament) {
  const fresh = await getTournament(tournament.id);
  if (fresh.bracketGenerated) return;

  const regs = await getRegistrations(tournament.id);
  if (regs.length < fresh.minParticipants || regs.length < 2) throw new Error("not-enough-players");

  // الترتيب حسب الرانك: الأعلى أول، وعند التساوي الأسبق تسجيلاً
  const seeded = [...regs].sort((a, b) => (b.rankOrder || 0) - (a.rankOrder || 0));
  const matches = await generateMatches(seeded.map((r) => ({ playerId: r.playerId, gamerTag: r.gamerTag })));

  const batch = writeBatch(db);
  matches.forEach((m) => {
    batch.set(doc(db, "tournaments", tournament.id, "matches", matchId(m.roundNumber, m.matchNumber)), m);
  });
  batch.update(doc(db, "tournaments", tournament.id), {
    status: "In Progress",
    bracketGenerated: true,
    totalRounds: roundsCount(regs.length),
    bracketPlayers: regs.length,
  });
  await batch.commit();
}

// يتشيك على البطولات ويطبق الإغلاق والتوليد التلقائي (FR-A3.1 + FR-A4.1)
// تنستدعى من لوحة الأدمن كل ما تنفتح
export async function syncTournaments(tournaments) {
  const updated = [];
  for (const t of tournaments) {
    let current = t;
    if (t.status === "Open" && effectiveStatus(t) === "Closed") {
      await closeRegistration(t.id);
      current = { ...t, status: "Closed" };
    }
    if (current.status === "Closed" && !current.bracketGenerated && current.registeredCount >= current.minParticipants) {
      try {
        await generateBracket(current);
        current = await getTournament(t.id);
      } catch {
        /* يظهر للأدمن في صفحة البطولة */
      }
    }
    updated.push(current);
  }
  return updated;
}

// FR-A4.3
export async function scheduleMatch(tournamentId, id, date) {
  await updateDoc(doc(db, "tournaments", tournamentId, "matches", id), {
    matchDate: Timestamp.fromDate(date),
  });
}

// FR-A5.1 + FR-A5.2: نتيجة المباراة وتقدّم الفائز للدور الجاي
export async function submitResult(tournament, match, winnerId, result) {
  const tid = tournament.id;
  const matchRef = doc(db, "tournaments", tid, "matches", match.id);
  const next = nextMatchOf(match, tournament.totalRounds);

  // Transaction: نقرأ المباراة من القاعدة لحظة الاعتماد عشان ما تنعتمد مرتين
  // (مثلاً لو الأدمن فاتح الصفحة في تبويبين، أو ضغط الزر مرتين)
  await runTransaction(db, async (tx) => {
    const fresh = (await tx.get(matchRef)).data();
    if (!fresh || fresh.status !== "Scheduled" || !fresh.player1Id || !fresh.player2Id) throw new Error("match-not-open");
    if (winnerId !== fresh.player1Id && winnerId !== fresh.player2Id) throw new Error("bad-winner");
    const loserId = winnerId === fresh.player1Id ? fresh.player2Id : fresh.player1Id;
    const winnerName = winnerId === fresh.player1Id ? fresh.player1Name : fresh.player2Name;

    tx.update(matchRef, { winnerId, result, status: "Completed" });

    if (next) {
      tx.update(doc(db, "tournaments", tid, "matches", next.id), {
        [`${next.slot}Id`]: winnerId,
        [`${next.slot}Name`]: winnerName,
      });
    } else {
      // هذا النهائي: البطولة خلصت
      tx.set(doc(db, "tournaments", tid, "registrations", winnerId), { finalPlacement: 1 }, { merge: true });
      tx.update(doc(db, "tournaments", tid), { status: "Completed" });
    }

    tx.set(
      doc(db, "tournaments", tid, "registrations", loserId),
      { finalPlacement: loserPlacement(match.roundNumber, tournament.totalRounds) },
      { merge: true },
    );
  });
}

// المباريات اللي تنتظر نتيجة في كل البطولات الجارية (للوحة التحكم)
export async function getPendingMatches(tournaments) {
  const running = tournaments.filter((t) => t.status === "In Progress");
  const lists = await Promise.all(
    running.map(async (t) => (await getMatches(t.id)).map((m) => ({ ...m, tournament: t }))),
  );
  return lists.flat().filter((m) => m.status === "Scheduled" && m.player1Id && m.player2Id);
}

/* =========================================================
   مدراء الفرق (managerRequests)
   ========================================================= */
export async function getMyManagerRequest(uid) {
  const snap = await getDocs(query(collection(db, "managerRequests"), where("managerId", "==", uid)));
  const list = snap.docs.map(withId).sort((a, b) => toDate(b.requestDate) - toDate(a.requestDate));
  return list[0] || null;
}

export async function listManagerRequests() {
  const snap = await getDocs(collection(db, "managerRequests"));
  return snap.docs.map(withId).sort((a, b) => toDate(b.requestDate) - toDate(a.requestDate));
}

// FR-A8.2
export async function reviewManagerRequest(request, approve, reason, adminId) {
  const status = approve ? "Approved" : "Rejected";
  const batch = writeBatch(db);
  batch.update(doc(db, "managerRequests", request.id), {
    status,
    adminId,
    reviewDate: serverTimestamp(),
    rejectReason: approve ? "" : reason.trim(),
  });
  batch.update(doc(db, "users", request.managerId), { approvalStatus: status });
  await batch.commit();
}

// المدير المرفوض يعدّل بيانات فريقه ويرسل الطلب من جديد
export async function resubmitManagerRequest(request, teamName, teamLink) {
  const batch = writeBatch(db);
  batch.update(doc(db, "managerRequests", request.id), {
    teamName: teamName.trim(),
    teamLink: teamLink.trim(),
    status: "Pending",
    requestDate: serverTimestamp(),
    rejectReason: "",
  });
  batch.update(doc(db, "users", request.managerId), { approvalStatus: "Pending" });
  await batch.commit();
}

