/** Nama untuk sapaan. Kata pendek di depan (Ni, I, M.) disertai kata berikutnya: "Ni Made", bukan "Ni". */
export function greetingName(fullName: string | null): string {
  const words = fullName?.trim().split(/\s+/) ?? [];
  if (!words[0]) return "Pengguna";
  const end = words.findIndex((w) => w.replace(/\W/g, "").length > 3);
  return words.slice(0, end === -1 ? words.length : end + 1).join(" ");
}
