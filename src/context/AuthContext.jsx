/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

// يحفظ المستخدم المسجّل ودوره (Player / TeamManager / Admin)
// وأي صفحة تقدر توصل له عن طريق useAuth()
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // بيانات users/{uid}
  const [loading, setLoading] = useState(true);

  const lastRequest = useRef(0);

  async function loadUser(firebaseUser) {
    const requestNo = ++lastRequest.current;
    let data = null;
    if (firebaseUser) {
      try {
        const snap = await getDoc(doc(db, "users", firebaseUser.uid));
        if (snap.exists()) data = { uid: firebaseUser.uid, ...snap.data() };
      } catch {
        data = null;
      }
    }
    // لو فيه طلب أحدث (مثلاً بعد التسجيل مباشرة) نتجاهل النتيجة القديمة
    if (requestNo !== lastRequest.current) return;
    setUser(data);
    setLoading(false);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, loadUser);
    return unsubscribe;
  }, []);

  const value = {
    user,
    loading,
    logout: () => signOut(auth),
    // نستدعيها بعد التسجيل أو تعديل البيانات عشان تتحدث
    refreshUser: () => loadUser(auth.currentUser),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

// الصفحة الرئيسية لكل دور بعد تسجيل الدخول
export function homeFor(user) {
  if (!user) return "/";
  if (user.role === "Admin") return "/admin";
  if (user.role === "TeamManager")
    return user.approvalStatus === "Approved" ? "/manager/search" : "/manager/status";
  return "/tournaments";
}
