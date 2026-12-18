/*
 * Zdroj dat: Google Tabulka „Moje Proč – cíle“, list „Cíle“.
 *  - řádek 4: názvy úkolů (úkol má sloupce „Cíl“ a „Stav“; úkol jen se „Stavem“ cíl nemá)
 *  - řádek 5: „Cíl“ | „Stav“
 *  - od řádku 6: jeden řádek = jeden člověk; do sloupců „Stav“ se zapisuje
 * Tabulka musí být nasdílená „Každý, kdo má odkaz → Čtenář“. Návod: NAVOD.md
 */
window.TRACKER_CONFIG = {
  sheetUrl: "https://docs.google.com/spreadsheets/d/1fbQAd-CmBGL14_CIbvkRBai4-Ou7u7S6i_DlDpySxAU/edit#gid=0",
  headerRange: "A4:Z5",  // názvy úkolů + Cíl/Stav
  dataRange: "A6:Z300",  // lidé
  // Jak se mají úkoly jmenovat na webu (název v tabulce → název na webu)
  rename: { "Info 1": "Lidé na Info 1", "FA": "Analýzy", "BJ": "BJ challenge" },
  // Rozpočet výpravy: měšec zlata pod letadlem; až se naplní, výprava platí.
  //  task  – sloupec, kam každý píše svoje BJ za celý kvartál; sčítají se za všechny dohromady
  //  goal  – kolik BJ potřebujeme za celý kvartál
  //  until – poslední den kvartálu; na webu je vidět, kolik dní zbývá a jaké tempo je potřeba
  //  since – druhý způsob, jak rozpočet spočítat: BJ na poradě 13. 12. (base) + součet sloupce
  //          „BJ na dotáhnutí“. Platí vyšší z obou čísel, takže rozpočet neklesne,
  //          dokud lidé nemají „Výkon za kvartál“ vyplněný. Nový kvartál: since smazat.
  // Název úkolu je první řádek záhlaví v tabulce; druhý řádek (např. „od 13. 12.“) je jen nápověda v tabulce.
  pool: {
    task: "Výkon za kvartál", title: "Rozpočet výpravy", label: "Bankovní jednotky", unit: "BJ",
    goal: 7000, until: "2026-12-31",
    since: { task: "BJ na dotáhnutí", base: 4015 }
  }
};
