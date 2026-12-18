# Jak to funguje: Google Tabulka → webovka

**Tabulka je databáze.** Lidé píšou čísla přímo do Google Tabulky. Webovka (GitHub Pages) si z ní data jen čte a zobrazuje je.

## Jak se webovka dívá do tabulky
- V souboru `config.js` je odkaz na tabulku (`sheetUrl`).
- Prohlížeč každého, kdo má webovku otevřenou, si od Googlu stáhne aktuální obsah tabulky (export CSV). Neběží u toho žádný server ani databáze.
- Stahuje se:
  - hned při otevření stránky,
  - pak **každých 30 sekund**, dokud je stránka otevřená a vidět,
  - když se uživatel na stránku vrátí z jiné záložky nebo aplikace.
- Google ukládá úpravy v tabulce okamžitě, takže **změna se na webu objeví zhruba do 30 s**, výjimečně o něco později.

## Tabulka „Moje Proč – cíle“ (list „Cíle“)
- **Řádek 4:** názvy úkolů (Pohovory, Info 1, Výkon za kvartál, BJ, BJ na dotáhnutí, …). Úkol má obvykle dva sloupce.
  Web bere jen první řádek názvu. Druhý řádek (nový řádek v buňce: Ctrl+Enter, na Macu ⌘+Enter) je nápověda jen pro tabulku, např. „od 13. 12.“ u BJ na dotáhnutí.
- **Řádek 5:** „Cíl“ a „Stav“. Úkol jen se sloupcem „Stav“ (Výkon za kvartál) nemá cíl.
- **Od řádku 6:** jeden řádek = jeden člověk. Do šedých sloupců **Cíl** se píše cíl (prázdné = úkol nemá), do žlutých sloupců **Stav** každý zapisuje, kolik už splnil.
- Šedé sloupce „Cíl“ a záhlaví jsou zamčené, upravovat je může jen Michael. Žluté sloupce „Stav“ může upravovat každý editor.
- Nový úkol přidáš dvojicí sloupců Cíl/Stav (název do řádku 4) a nového člověka novým řádkem. Webovka si to načte sama, čte sloupce až po Z a řádky až po 300.
- Každý úkol váží v procentech stejně, takže cíl 600 BJ se počítá stejně jako cíl 3 pohovorů.

## Nastavení (jednou)
1. V tabulce klikni na **Sdílet → Obecný přístup → Každý, kdo má odkaz → Čtenář**. Bez toho ji webovka nepřečte.
   Členům týmu dej právo **Editor** (přes jejich Google e-mail).
2. Odkaz na tabulku a názvy listů jsou v `config.js`, ten je už vyplněný.
3. Zapni GitHub Pages: Settings → Pages → větev s kódem, složka `/ (root)`.

## Zapisování
Na webu stačí kliknout na **✏️ Zapsat splnění**, nebo na svoje jméno v Posádce. Otevře se tabulka (po kliknutí na jméno rovnou na jeho řádku) a tam se přepíše číslo ve sloupci „Stav“.

**Volitelně:** aby si lidé nepřepisovali čísla navzájem, nastav v tabulce u každého řádku *Data → Chránit listy a rozsahy* a povol ho jen tomu jednomu člověku.

## Dobré vědět
- Obsah tabulky (jména, čísla) uvidí každý, kdo má odkaz na webovku.
- Funguje to s **Google Tabulkami**. Excel v OneDrivu takhle z webovky číst nejde, ale soubor .xlsx jde do Google Tabulek normálně nahrát.

## Bankovní jednotky (BJ): tři sloupce
| Sloupec v tabulce | Co do něj patří | Na webu |
|---|---|---|
| **Výkon za kvartál** (jen „Stav“) | všechny moje BJ za celý kvartál | sčítá se do **rozpočtu výpravy** 💰; u jména zlatý řádek „💰 … BJ za kvartál“ |
| **BJ** (Cíl/Stav) | vlastní challenge, kdo si ji dal | úkol „BJ challenge“ |
| **BJ na dotáhnutí** (Cíl/Stav, v tabulce „od 13. 12.“) | BJ od porady 13. 12., cíl 375 na člověka | úkol „BJ na dotáhnutí“ |

Nový obchod za BJ se tedy připíše do „Výkonu za kvartál“ i do „BJ na dotáhnutí“ (a kdo má challenge, i do „BJ“).

## Rozpočet výpravy
- Cíl je **7 000 BJ za celý kvartál** (do 31. 12.). Na webu je to **měšec zlata 💰** pod letadlem, který se posouvá k ostrovu. Pod ním je vidět, kolik dní kvartálu zbývá, kolik BJ chybí a jaké tempo je potřeba. Při 7 000 BJ je rozpočet naplněný a výprava platí.
- Rozpočet se počítá dvěma způsoby a **platí vyšší číslo**:
  1. součet sloupce **Výkon za kvartál** za všechny,
  2. **4 015 BJ** (stav na poradě 13. 12.) + součet sloupce **BJ na dotáhnutí**
- Dokud lidé nemají „Výkon za kvartál“ vyplněný, počítá se tedy podle porady a rozpočet neklesne. Na kartě „Rozpočet výpravy“ je napsané, podle čeho se zrovna počítá; po najetí myší je vidět celý výpočet.
- Nastavení je v `config.js` (`pool`): `goal` = cíl, `until` = konec kvartálu, `task` = sloupec s výkonem za kvartál, `since` = sloupec BJ na dotáhnutí a stav na poradě (`base`).
- **Nový kvartál:** v `config.js` nový `goal` a `until`, `since` smazat (nebo dát nové datum porady), v tabulce vymazat staré BJ.
