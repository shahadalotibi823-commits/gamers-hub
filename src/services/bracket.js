// منطق البراكت (Single Elimination)
// FR-A4.1 توليد الجدول تلقائيًا   FR-A4.2 إضافة الـ Byes   FR-A5.2 تقدّم الفائز
import { BracketsManager } from "brackets-manager";
import { InMemoryDatabase } from "brackets-memory-db";
import { tr } from "../i18n";

// أقرب رقم من قوى العدد 2 (4، 8، 16 ...) يساوي أو أكبر من عدد اللاعبين
export function bracketSize(count) {
  let size = 2;
  while (size < count) size *= 2;
  return size;
}

// عدد الأدوار: 8 لاعبين = 3 أدوار (ربع، نصف، نهائي)
export function roundsCount(count) {
  return Math.log2(bracketSize(count));
}

/**
 * يولّد مباريات البطولة باستخدام brackets-manager.js
 * players: مرتبين من الأعلى رانك للأقل [{ playerId, gamerTag }]
 * يرجع مصفوفة مباريات جاهزة تنحفظ في tournaments/{id}/matches
 */
export async function generateMatches(players) {
  const size = bracketSize(players.length);

  // المقاعد الفاضية = null، والمكتبة تحولها لـ BYE
  // ترتيب inner_outer يخلي الـ BYE تروح للمصنفين الأعلى (المصنف 1 ضد آخر مقعد)
  const seeding = [...players.map((p) => p.playerId), ...Array(size - players.length).fill(null)];

  const manager = new BracketsManager(new InMemoryDatabase());
  await manager.create.stage({
    tournamentId: 0,
    name: "Main",
    type: "single_elimination",
    seeding,
    settings: { seedOrdering: ["inner_outer"] },
  });

  const data = await manager.get.stageData(0);
  const participantId = {}; // رقم المكتبة الداخلي ← playerId حقنا
  data.participant.forEach((p) => (participantId[p.id] = p.name));
  const roundNumber = {};
  data.round.forEach((r) => (roundNumber[r.id] = r.number));
  const nameOf = Object.fromEntries(players.map((p) => [p.playerId, p.gamerTag]));

  const matches = data.match.map((m) => {
    const p1 = m.opponent1?.id != null ? participantId[m.opponent1.id] : null;
    const p2 = m.opponent2?.id != null ? participantId[m.opponent2.id] : null;
    // opponent === null معناها مقعد BYE (مو لاعب بانتظار نتيجة)
    const isBye = m.opponent1 === null || m.opponent2 === null;
    return {
      roundNumber: roundNumber[m.round_id],
      matchNumber: m.number,
      player1Id: p1,
      player2Id: p2,
      player1Name: p1 ? nameOf[p1] : null,
      player2Name: p2 ? nameOf[p2] : null,
      winnerId: isBye ? p1 || p2 : null,
      matchDate: null,
      result: isBye ? "BYE" : null,
      status: isBye ? "Bye" : "Scheduled",
    };
  });

  // المكتبة أصلاً تقدّم لاعبي الـ BYE للدور الثاني، فما نحتاج نسوي شي إضافي
  return matches.sort((a, b) => a.roundNumber - b.roundNumber || a.matchNumber - b.matchNumber);
}

// رقم المستند في Firestore، مثل R1-M2
export function matchId(roundNumber, matchNumber) {
  return `R${roundNumber}-M${matchNumber}`;
}

// المباراة اللي يروح لها الفائز: الدور الجاي، ونص رقم المباراة
// المباراة 1 و 2 يروحون للمباراة 1 (الأولى خانة player1 والثانية player2)
export function nextMatchOf(match, totalRounds) {
  if (match.roundNumber >= totalRounds) return null; // النهائي
  return {
    id: matchId(match.roundNumber + 1, Math.ceil(match.matchNumber / 2)),
    slot: match.matchNumber % 2 === 1 ? "player1" : "player2",
  };
}

// كم فوز يحتاج اللاعب عشان يكسب المباراة حسب نظامها (Bo3 = 2، Bo5 = 3)
// format مثل "Bo3" أو "Bo3 · النهائي Bo5". لو ما فيه نظام نرجع null (بدون تحقق)
export function winsNeeded(format, isFinal) {
  if (!format) return null;
  const finalBo = format.match(/النهائي\s*Bo(\d+)/);
  const bo = isFinal && finalBo ? +finalBo[1] : +(format.match(/Bo(\d+)/)?.[1] || 0);
  return bo ? Math.ceil(bo / 2) : null;
}

// مركز الخاسر: خاسر النهائي 2، خاسر نصف النهائي 3، خاسر الربع 5 ...
export function loserPlacement(roundNumber, totalRounds) {
  return 2 ** (totalRounds - roundNumber) + 1;
}

export function roundName(roundNumber, totalRounds) {
  const fromEnd = totalRounds - roundNumber;
  if (fromEnd === 0) return tr("النهائي", "Final");
  if (fromEnd === 1) return tr("نصف النهائي", "Semi-final");
  if (fromEnd === 2) return tr("ربع النهائي", "Quarter-final");
  return tr(`دور الـ ${2 ** (fromEnd + 1)}`, `Round of ${2 ** (fromEnd + 1)}`);
}

export function roundNameEn(roundNumber, totalRounds) {
  const fromEnd = totalRounds - roundNumber;
  if (fromEnd === 0) return "FINAL";
  if (fromEnd === 1) return "SEMI-FINAL";
  if (fromEnd === 2) return "QUARTER-FINAL";
  return `ROUND OF ${2 ** (fromEnd + 1)}`;
}

export function placementLabel(placement) {
  if (placement === 1) return tr("المركز الأول", "1st place");
  if (placement === 2) return tr("المركز الثاني", "2nd place");
  if (placement === 3) return tr("نصف النهائي", "Semi-final");
  if (placement === 5) return tr("ربع النهائي", "Quarter-final");
  if (placement) return tr(`دور الـ ${(placement - 1) * 2}`, `Round of ${(placement - 1) * 2}`);
  return null;
}

// رقم المباراة العام في البراكت (M1، M2 ...) زي التصميم
export function globalMatchNumber(match, totalRounds, playersInBracket) {
  let before = 0;
  let inRound = bracketSize(playersInBracket) / 2;
  for (let r = 1; r < match.roundNumber && r <= totalRounds; r++) {
    before += inRound;
    inRound /= 2;
  }
  return before + match.matchNumber;
}
