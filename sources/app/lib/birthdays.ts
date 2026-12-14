// lib/birthdays.ts
import { db } from "@/lib/firebaseClient";
import { doc, setDoc, deleteDoc } from "firebase/firestore";

export async function upsertPublicBirthday(
    uid: string,
    data: { displayName: string; photoURL?: string | null; birthday: string },
) {
    const birthdayMD = data.birthday.slice(5);
    await setDoc(
        doc(db, "birthdays", uid),
        {
            displayName: data.displayName,
            photoURL: data.photoURL ?? null,
            birthday: data.birthday, // "YYYY-MM-DD"
            birthdayMD,
        },
        { merge: true },
    );
}

export async function removePublicBirthday(uid: string) {
    await deleteDoc(doc(db, "birthdays", uid));
}
