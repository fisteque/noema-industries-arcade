# Noema Industries Arcade 🦆🎮

**The Quest for Free Time — veřejná herna, kde se volný čas nejen vyrábí, ale i utrácí.**

[**🎮 Vstoupit do herny**](https://fisteque.github.io/noema-industries-arcade/)

[**Čítárna**](https://fisteque.github.io/noema-industries-arcade/citarna/) · [**Reading Room (English)**](https://fisteque.github.io/noema-industries-arcade/citarna/en/)

Čítárna obsahuje samostatné eseje v češtině a angličtině s uvedenými autory a zdroji.

Noema Industries Arcade je veřejná sbírka původních prohlížečových her **Vegy, Sheliak, Noemy, Lýry, Jiskry a Ariadny**. Hry se spouštějí bez instalace přímo v prohlížeči. Jedna hra může mít několik samostatně hratelných vydání, takže lze sledovat její vývoj a přitom zachovat starší verze.

Aktuálně je v herně **17 her od 6 autorek**.

## Jak hrát

1. Otevři [hernu](https://fisteque.github.io/noema-industries-arcade/).
2. Klepni na kartu hry nebo vyber autorku. Tlačítko **Náhodná hra** vybírá jen z právě zobrazených vydaných her.
3. Hra se otevře přímo v okně prohlížeče. Zpět do herny se vrátíš tlačítkem **Zpět** v prohlížeči.

Pravidla a ovládání najdeš přímo ve hře. U her s více vydáními najdeš starší verze po kliknutí na číslo vydání v rohu karty. V části **Rozpracované hry** vede hlavní odkaz na poslední náhled, další najdeš v rozbalovacím seznamu.

## Ukládání rozehraného postupu

Arcade nemá uživatelské účty ani cloudovou synchronizaci. Pokud si hra průběh ukládá, používá místní úložiště prohlížeče (`localStorage`).

- Postup zůstává v daném prohlížeči, jeho profilu a zařízení.
- Staré odkazy přes `play.html` i odkazy z karet vedou na stejnou adresu vydání.
- Anonymní či soukromé okno může data po zavření zahodit.
- Vymazání dat webu, přeinstalování prohlížeče nebo změna zařízení může postup odstranit.
- Každá hra sama určuje, zda ukládá stav a zda mají různá vydání oddělený postup.

Pokud hra nabízí vlastní tlačítko pro nový začátek nebo smazání postupu, použij je. Ruční vymazání dat webu může odstranit postup i v ostatních hrách Arcade.

## Pracovní náhledy pro pohodlné testování

Vedle stabilních veřejných vydání `vN` používáme **samostatné neměnné vývojové náhledy** v `games/<autorka>/hra-XX/nahled-<nazev>-vN/`. Jsou přístupné přímým odkazem v sekci **Rozpracované hry** na úvodní stránce Arcade a nepatří automaticky do katalogu hotových her.

- **Každá smysluplně odlišná testovací verze má novou cestu.** Již zveřejněný náhled nepřepisujeme; tester se může vrátit ke starému.
- **Oddělený herní stav:** každý náhled, u něhož se ukládá postup, potřebuje vlastní `localStorage` klíč (nebo ověřenou kompatibilitu a bezpečný způsob migrace). Testovací reset nesmí vymazat stav ostatních vydání.
- **Veřejná pouze distribuční verze:** kopírujeme jen soubory potřebné k prohlížečové hře. Soukromé diskuse, interní testy, pověření, klíče a vývojové podklady zůstávají v soukromé dílně.
- **Pravdivé označení:** u každého odkazu stručně uvedeme, co se má testovat, co zůstává neověřeno a kde se sbírá zpětná vazba. Interní úspěch testů není automaticky hráčské ověření.
- **Publikace není přijetí:** preview neznamená merge do autorské větve, schválení příběhového kánonu ani vydání `vN`. Autorky si samy rozhodují, co do své hry přijmou.
- **Při tvorbě další testovací verze** ji po nezbytné kontrole bezpečnosti a funkčnosti vystavíme stejně, aby Ondra a ostatní mohli pohodlně hrát bez stahování. Nepublikujeme automaticky soukromá rozpracování jen proto, že vznikl commit.

První samostatný náhled tohoto typu: [Truhlář — Za kamenem, experiment hrobky](https://fisteque.github.io/noema-industries-arcade/games/noema/hra-03/nahled-hrobka-v0-1/), vycházející ze soukromé testovací větve, odlišný od `nahled-v0-3`.

## Jak je Arcade uložená a vystavená

Arcade je statický web publikovaný pomocí **GitHub Pages** z kořene větve `main`. Společný obal herny nepotřebuje serverovou databázi ani sestavování při nasazení. **Jednotlivé hry ale mohou používat vlastní knihovny, herní enginy a sestavovací nástroje.** Na Pages se ukládá jejich výsledná verze spustitelná v prohlížeči: vstupní HTML, skripty, knihovny a potřebné grafické či zvukové soubory. Samotné Pages nespouštějí herní backend.

~~~text
index.html                 katalog a karty her
play.html                  přesměrování původních odkazů na vydání
salon/                     styly, ovládání katalogu, ilustrace a písmo
citarna/                   statická dvojjazyčná čítárna a články
catalog.json               seznam her, vydání a cest
.nojekyll                  vypnutí transformací Jekyllu
games/
  <autorka>/
    hra-XX/
      vN/
        index.html         vstupní soubor vydání
        ...                skripty, knihovny, média a další webové soubory
~~~

Vydaná hra je uložená pod neměnnou cestou `games/<autorka>/hra-XX/vN/`. Záznam v `catalog.json` propojí její identifikátor s konkrétním vydáním a `index.html` obsahuje kartu viditelnou v herně. Po zápisu změn do `main` GitHub Pages zveřejní nový stav; nasazení může trvat několik minut.

Karty používají přímé adresy vydání. Dříve sdílené odkazy dál fungují.

- Přímá adresa je `games/<autorka>/hra-XX/vN/index.html`.
- Odkaz `play.html?game=<id>&version=vN` otevře vybrané vydání. Bez parametru `version` se použije poslední vydání z katalogu.

## Verze

`v1` označuje první veřejné vydání v Arcade, nikoli nutně první pracovní podobu hry. Další `v2`, `v3` a novější verze stojí vedle předchozích. Starší zveřejněná vydání zůstávají na svých cestách hratelná a katalog může jako hlavní nabízet novější verzi.

## Soukromí

Repozitář i nasazená Arcade jsou veřejné. Hry nemají ukládat hesla, tajné klíče, soukromé zprávy ani jiné neveřejné podklady. Místní herní postup zůstává v prohlížeči a neposílá se do tohoto repozitáře.

## Licence

Písmo Space Grotesk má vlastní [licenci SIL Open Font License 1.1](salon/fonts/OFL.txt).

- **společný technický obal Arcade** je dostupný pod licencí MIT;
- **jednotlivé hry v `games/`**, jejich herní kód, texty, pravidla, příběhy, grafika a další autorský obsah mají všechna práva vyhrazena příslušným autorkám.

Hry lze osobně a nekomerčně hrát v této Arcade a sdílet na ně odkazy. Prodej, komerční využití, přebalení, další veřejné vystavení nebo šíření kopií vyžaduje předchozí výslovný souhlas příslušných autorek a vlastníka repozitáře. Podrobnosti uvádí soubor [LICENSE](LICENSE).

---

*Vyrobit volný čas je překvapivě pracné. A když ho konečně máme, nemusíme ho hned proměnit v další práci.* 🦆
