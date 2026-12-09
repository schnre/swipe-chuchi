// Italienische Küche, Teil 7: Antipasti, Contorni und Dolci.
import type { Rezept } from '../typen';
import { gruppe, rezept, z } from './hilfen';

export const ITALIEN_7: Rezept[] = [
  rezept({
    id: 'crostini-toscani', titel: 'Crostini toscani', untertitel: 'mit Geflügelleberpaste',
    kueche: 'italien', gang: 'vorspeise', zeit: 30, aktiv: 25, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: [], hauptzutat: 'poulet', wiki: 'Crostini', emoji: '🍞',
    portionen: 6,
    zutaten: [
      z(250, 'g', 'pouletleber'), z(1, '', 'schalotte', 'fein gehackt'), z(30, 'g', 'butter'), z(2, 'EL', 'olivenoel'),
      z(0.5, 'dl', 'vin_santo', 'oder Marsala'), z(1, 'EL', 'kapern'), z(3, 'Blatt', 'salbei'), z(0.5, 'dl', 'huehnerbouillon'),
      z(1, '', 'ciabatta', 'in Scheiben, geröstet'), z(null, '', 'salz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Leber von Sehnen befreien und grob hacken.',
      'Schalotte in Öl und der Hälfte der Butter andünsten. Leber und Salbei dazugeben und 5 Minuten braten, bis sie innen noch leicht rosa ist.',
      'Mit Vin Santo ablöschen und einkochen. Kapern und Bouillon dazugeben und 5 Minuten köcheln.',
      'Salbei entfernen, alles mit der restlichen Butter grob hacken oder mixen. Würzen.',
      'Brotscheiben kurz in Bouillon tauchen und mit der warmen Leberpaste bestreichen.',
    ],
  }),
  rezept({
    id: 'panzanella', titel: 'Panzanella', untertitel: 'toskanischer Brotsalat mit Tomaten und Gurke',
    kueche: 'italien', gang: 'vorspeise', zeit: 30, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['resten', 'schnell'], saison: ['sommer'], hauptzutat: 'gemuese', wiki: 'Panzanella', emoji: '🥗',
    zutaten: [
      z(300, 'g', 'brot', 'toskanisches Brot vom Vortag'), z(500, 'g', 'tomaten', 'reif, in Stücken'), z(1, '', 'gurke', 'in Scheiben'),
      z(1, '', 'rote_zwiebel', 'in feinen Ringen'), z(1, 'Bund', 'basilikum'), z(3, 'EL', 'essig', 'Rotweinessig'),
      z(0.8, 'dl', 'olivenoel'), z(null, '', 'salz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Zwiebelringe 10 Minuten in kaltes Wasser mit einem Schuss Essig legen – so werden sie milder.',
      'Brot in Stücke zupfen, kurz mit Wasser beträufeln und leicht ausdrücken (oder geröstet verwenden).',
      'Tomaten, Gurke, abgetropfte Zwiebel und Brot in eine Schüssel geben.',
      'Mit Essig, Öl, Salz und Pfeffer mischen, Basilikum zerzupfen und dazugeben. 20 Minuten ziehen lassen.',
    ],
  }),
  rezept({
    id: 'carpaccio', titel: 'Carpaccio di manzo', untertitel: 'mit Rucola, Parmesan und Zitrone',
    kueche: 'italien', gang: 'vorspeise', zeit: 20, aktiv: 20, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: ['sommer'], hauptzutat: 'rind', wiki: 'Carpaccio', emoji: '🥩',
    zutaten: [
      z(300, 'g', 'rindsfilet', 'sehr frisch, Mittelstück'), z(50, 'g', 'rucola'), z(40, 'g', 'parmesan', 'gehobelt'),
      z(1, '', 'zitrone', 'Saft'), z(4, 'EL', 'olivenoel'), z(1, 'EL', 'kapern', 'nach Belieben'),
      z(null, '', 'salz', 'Meersalz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Filet in Klarsichtfolie wickeln und 1 Stunde im Tiefkühler anfrieren lassen.',
      'Mit einem sehr scharfen Messer in hauchdünne Scheiben schneiden. Scheiben zwischen Klarsichtfolie noch dünner klopfen.',
      'Fleisch auf kalten Tellern auslegen.',
      'Mit Zitronensaft und Olivenöl beträufeln, salzen und pfeffern. Rucola, Parmesan und Kapern darauf verteilen und sofort servieren.',
    ],
  }),
  rezept({
    id: 'bresaola-rucola', titel: 'Bresaola con rucola e grana', untertitel: 'Rindfleischschinken aus dem Veltlin',
    kueche: 'italien', gang: 'vorspeise', zeit: 10, aktiv: 10, schwierigkeit: 1,
    anlaesse: ['schnell', 'gaeste'], saison: [], hauptzutat: 'rind', wiki: 'Bresaola', emoji: '🥗',
    zutaten: [
      z(150, 'g', 'bresaola', 'hauchdünn geschnitten'), z(80, 'g', 'rucola'), z(50, 'g', 'parmesan', 'gehobelt'),
      z(1, '', 'zitrone'), z(3, 'EL', 'olivenoel'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Bresaola-Scheiben leicht überlappend auf Tellern auslegen.',
      'Rucola in die Mitte geben und Parmesan darüberhobeln.',
      'Mit Zitronensaft und Olivenöl beträufeln und pfeffern. Mit Zitronenschnitzen servieren.',
    ],
  }),
  rezept({
    id: 'finocchi-arance', titel: 'Insalata di finocchi e arance', untertitel: 'sizilianischer Fenchel-Orangen-Salat',
    kueche: 'italien', gang: 'vorspeise', zeit: 15, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['schnell', 'gaeste'], saison: ['winter'], hauptzutat: 'gemuese', wiki: 'Fenchel', emoji: '🍊',
    zutaten: [
      z(2, '', 'fenchel'), z(3, '', 'orange'), z(0.5, '', 'rote_zwiebel', 'in feinen Ringen'), z(40, 'g', 'oliven'),
      z(4, 'EL', 'olivenoel'), z(null, '', 'salz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Fenchel halbieren, Strunk entfernen und quer in hauchdünne Scheiben hobeln. Das Fenchelgrün beiseitelegen.',
      'Orangen mit einem Messer so schälen, dass auch die weisse Haut entfernt ist. In Scheiben schneiden, Saft auffangen.',
      'Fenchel, Orangen, Zwiebel und Oliven auf einer Platte anrichten.',
      'Aufgefangenen Orangensaft mit Öl, Salz und Pfeffer verrühren, darüberträufeln und mit Fenchelgrün garnieren.',
    ],
  }),
  rezept({
    id: 'funghi-trifolati', titel: 'Funghi trifolati', untertitel: 'gebratene Pilze mit Knoblauch und Petersilie',
    kueche: 'italien', gang: 'beilage', zeit: 20, aktiv: 20, schwierigkeit: 1,
    anlaesse: ['schnell', 'alltag'], saison: ['herbst'], hauptzutat: 'gemuese', wiki: 'Champignons', emoji: '🍄',
    zutaten: [
      z(600, 'g', 'pilze', 'gemischt'), z(2, 'Zehe', 'knoblauch', 'gehackt'), z(4, 'EL', 'olivenoel'), z(1, 'Bund', 'petersilie', 'gehackt'),
      z(0.5, 'dl', 'weisswein'), z(null, '', 'salz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Pilze putzen und in Scheiben oder Stücke schneiden.',
      'Öl in einer grossen Bratpfanne stark erhitzen. Pilze darin portionenweise anbraten, bis die Flüssigkeit verdampft ist.',
      'Knoblauch dazugeben, mit Weisswein ablöschen und einkochen.',
      'Mit Petersilie, Salz und Pfeffer abschmecken.',
    ],
  }),
  rezept({
    id: 'patate-rosmarino', titel: 'Patate al forno', untertitel: 'Ofenkartoffeln mit Rosmarin und Knoblauch',
    kueche: 'italien', gang: 'beilage', zeit: 50, aktiv: 10, schwierigkeit: 1,
    anlaesse: ['alltag', 'kinder'], saison: [], hauptzutat: 'kartoffeln', wiki: 'Ofenkartoffel', emoji: '🥔',
    zutaten: [
      z(1, 'kg', 'kartoffeln_fest', 'in Schnitzen'), z(5, 'EL', 'olivenoel'), z(4, 'Zehe', 'knoblauch', 'ungeschält, angedrückt'),
      z(3, 'Zweig', 'rosmarin'), z(null, '', 'salz', 'grobes Meersalz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Ofen auf 220 °C vorheizen. Kartoffeln 5 Minuten in Salzwasser vorkochen und gut abtropfen lassen.',
      'Mit Öl, Knoblauch, Rosmarin, Salz und Pfeffer mischen und auf einem Blech verteilen.',
      'In der Mitte des Ofens 35–40 Minuten goldbraun und knusprig backen, nach der Hälfte einmal wenden.',
    ],
  }),
  rezept({
    id: 'spinaci-romana', titel: 'Spinaci alla romana', untertitel: 'Spinat mit Rosinen und Pinienkernen',
    kueche: 'italien', gang: 'beilage', zeit: 20, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['schnell', 'alltag'], saison: ['fruehling', 'herbst'], hauptzutat: 'gemuese', wiki: 'Spinat', emoji: '🥬',
    zutaten: [
      z(800, 'g', 'spinat'), z(30, 'g', 'rosinen', 'eingeweicht'), z(30, 'g', 'pinienkerne'), z(1, 'Zehe', 'knoblauch'),
      z(3, 'EL', 'olivenoel'), z(null, '', 'salz'), z(null, '', 'pfeffer'),
    ],
    schritte: [
      'Pinienkerne in einer trockenen Pfanne goldbraun rösten.',
      'Spinat in wenig Salzwasser kurz zusammenfallen lassen, abgiessen und gut ausdrücken.',
      'Knoblauch im Öl anziehen lassen und wieder entfernen. Spinat, Rosinen und Pinienkerne dazugeben und 3 Minuten schwenken.',
      'Mit Salz und Pfeffer abschmecken.',
    ],
  }),
  rezept({
    id: 'cipolline-agrodolce', titel: 'Cipolline in agrodolce', untertitel: 'süss-saure Zwiebelchen mit Balsamico',
    kueche: 'italien', gang: 'beilage', zeit: 45, aktiv: 20, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: ['herbst', 'winter'], hauptzutat: 'gemuese', wiki: 'Borettane', emoji: '🧅',
    zutaten: [
      z(600, 'g', 'silberzwiebeln', 'frische Borettane oder kleine Zwiebeln'), z(30, 'g', 'butter'), z(2, 'EL', 'zucker'),
      z(4, 'EL', 'balsamico'), z(1, 'dl', 'wasser'), z(1, '', 'lorbeer'), z(null, '', 'salz'),
    ],
    schritte: [
      'Zwiebelchen 2 Minuten in kochendem Wasser blanchieren, dann lassen sie sich leicht schälen.',
      'Butter und Zucker in einer Pfanne hell karamellisieren. Zwiebeln dazugeben und rundum glasieren.',
      'Balsamico, Wasser, Lorbeer und Salz dazugeben und zugedeckt 20 Minuten köcheln.',
      'Deckel abnehmen und einkochen, bis die Zwiebeln glänzen. Warm zum Braten oder kalt als Antipasto servieren.',
    ],
  }),
  rezept({
    id: 'cannoli', titel: 'Cannoli siciliani', untertitel: 'knusprige Röllchen mit Ricottacreme',
    kueche: 'italien', gang: 'dessert', zeit: 30, aktiv: 30, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: [], hauptzutat: 'suess', wiki: 'Cannoli', emoji: '🥮',
    portionen: 12,
    zutaten: [
      z(12, '', 'cannoli_schalen'), z(500, 'g', 'ricotta', 'gut abgetropft'), z(100, 'g', 'puderzucker'), z(50, 'g', 'schokolade', 'fein gehackt'),
      z(40, 'g', 'orangeat', 'fein gehackt'), z(1, 'TL', 'zimt', 'nach Belieben'), z(30, 'g', 'pistazien', 'gehackt'),
      z(null, '', 'puderzucker', 'zum Bestäuben'),
    ],
    schritte: [
      'Ricotta über Nacht in einem Sieb abtropfen lassen, dann durch ein feines Sieb streichen.',
      'Mit Puderzucker und Zimt glatt rühren. Schokolade und Orangeat untermischen. Kühl stellen.',
      'Creme erst unmittelbar vor dem Servieren mit einem Spritzsack in die Schalen füllen, damit sie knusprig bleiben.',
      'Enden in gehackte Pistazien tauchen und mit Puderzucker bestäuben.',
    ],
  }),
  rezept({
    id: 'torta-caprese', titel: 'Torta caprese', untertitel: 'Schokoladen-Mandel-Kuchen ohne Mehl',
    kueche: 'italien', gang: 'dessert', zeit: 60, aktiv: 20, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: [], hauptzutat: 'suess', wiki: 'Torta caprese', emoji: '🍫',
    portionen: 10,
    zutaten: [
      z(200, 'g', 'schokolade'), z(200, 'g', 'butter'), z(200, 'g', 'zucker'), z(4, '', 'eier', 'getrennt'), z(200, 'g', 'mandeln'),
      z(1, 'Prise', 'salz'), z(null, '', 'puderzucker', 'zum Bestäuben'),
    ],
    schritte: [
      'Ofen auf 170 °C vorheizen. Springform (24 cm) mit Backpapier auslegen.',
      'Schokolade und Butter zusammen schmelzen und etwas abkühlen lassen.',
      'Eigelb mit der Hälfte des Zuckers schaumig rühren. Schokolade und Mandeln dazumischen.',
      'Eiweiss mit Salz steif schlagen, restlichen Zucker einrieseln lassen. Eischnee sorgfältig unter die Masse ziehen.',
      'In die Form füllen und 40–45 Minuten backen – der Kern darf noch feucht sein. Auskühlen lassen und mit Puderzucker bestäuben.',
    ],
    tipp: 'Glutenfrei und am Tag danach noch saftiger.',
  }),
  rezept({
    id: 'crostata', titel: 'Crostata di marmellata', untertitel: 'Mürbeteigkuchen mit Konfitüre und Gitter',
    kueche: 'italien', gang: 'dessert', zeit: 75, aktiv: 25, schwierigkeit: 1,
    anlaesse: ['kinder', 'alltag'], saison: [], hauptzutat: 'suess', wiki: 'Crostata', emoji: '🥧',
    portionen: 8,
    zutaten: [
      gruppe('Pasta frolla', z(300, 'g', 'mehl'), z(150, 'g', 'butter', 'kalt, in Würfeln'), z(120, 'g', 'zucker'), z(1, '', 'eier'),
        z(1, '', 'eier', 'nur Eigelb'), z(1, '', 'zitrone', 'abgeriebene Schale'), z(0.5, 'TL', 'backpulver'), z(1, 'Prise', 'salz')),
      z(350, 'g', 'konfituere', 'Aprikose oder Kirsche'),
    ],
    schritte: [
      'Mehl, Zucker, Backpulver, Salz und Zitronenschale mischen. Butter dazugeben und zwischen den Fingern krümelig reiben.',
      'Ei und Eigelb dazugeben und rasch zu einem Teig zusammenfügen. 30 Minuten kühl stellen.',
      'Ofen auf 180 °C vorheizen. Zwei Drittel des Teigs auswallen und eine Tarteform (26 cm) damit auslegen. Konfitüre daraufstreichen.',
      'Restlichen Teig auswallen, in Streifen schneiden und gitterartig darauflegen.',
      'In der unteren Ofenhälfte 35 Minuten goldbraun backen. In der Form auskühlen lassen.',
    ],
  }),
  rezept({
    id: 'bonet', titel: 'Bonet', untertitel: 'piemontesischer Schokoladen-Amaretti-Pudding',
    kueche: 'italien', gang: 'dessert', zeit: 90, aktiv: 25, schwierigkeit: 2,
    anlaesse: ['gaeste', 'festlich'], saison: ['herbst', 'winter'], hauptzutat: 'suess', wiki: 'Bonet', emoji: '🍮',
    portionen: 6,
    zutaten: [
      z(150, 'g', 'zucker', 'für den Caramel'), z(5, 'dl', 'milch'), z(4, '', 'eier'), z(80, 'g', 'zucker'), z(30, 'g', 'kakao'),
      z(100, 'g', 'amaretti', 'zerbröselt'), z(2, 'EL', 'rum', 'oder Marsala'), z(1, 'EL', 'kaffee'),
    ],
    schritte: [
      'Zucker für den Caramel mit 2 EL Wasser hellbraun karamellisieren und sofort in eine Cakeform (ca. 25 cm) giessen und verteilen.',
      'Ofen auf 160 °C vorheizen. Eier und Zucker verquirlen. Kakao, Amaretti, Rum und Espresso dazugeben.',
      'Milch erwärmen und unter Rühren dazugiessen. Masse in die Form füllen.',
      'Form in ein tiefes Blech stellen, heisses Wasser bis zur halben Höhe einfüllen und 50–60 Minuten im Wasserbad stocken lassen.',
      'Auskühlen lassen und mindestens 4 Stunden kühlen. Zum Servieren auf eine Platte stürzen.',
    ],
  }),
  rezept({
    id: 'amaretti-morbidi', titel: 'Amaretti morbidi', untertitel: 'weiche Mandelguetzli',
    kueche: 'italien', gang: 'dessert', zeit: 35, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['festlich', 'gaeste'], saison: ['winter'], hauptzutat: 'suess', wiki: 'Amaretti', emoji: '🍪',
    portionen: 25,
    zutaten: [
      z(250, 'g', 'mandeln'), z(200, 'g', 'zucker'), z(2, '', 'eier', 'nur Eiweiss'), z(1, 'Prise', 'salz'),
      z(1, '', 'zitrone', 'abgeriebene Schale'), z(1, 'TL', 'bittermandelaroma', 'nach Belieben'), z(80, 'g', 'puderzucker', 'zum Wälzen'),
    ],
    schritte: [
      'Ofen auf 170 °C vorheizen. Mandeln, Zucker und Zitronenschale mischen.',
      'Eiweiss mit Salz zu weichem Schnee schlagen und mit dem Aroma unter die Mandelmischung ziehen. Die Masse ist klebrig.',
      'Mit feuchten Händen walnussgrosse Kugeln formen, im Puderzucker wälzen und auf ein Blech mit Backpapier setzen. Leicht flach drücken.',
      '12–15 Minuten backen, bis sie rissig, aber innen noch weich sind.',
    ],
  }),
  rezept({
    id: 'ciambellone', titel: 'Ciambellone', untertitel: 'italienischer Gugelhopf zum Frühstück',
    kueche: 'italien', gang: 'zmorge', zeit: 60, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['kinder', 'alltag'], saison: [], hauptzutat: 'suess', wiki: 'Ciambellone', emoji: '🍩',
    portionen: 12,
    zutaten: [
      z(3, '', 'eier'), z(200, 'g', 'zucker'), z(1.2, 'dl', 'oel'), z(1.2, 'dl', 'milch'), z(1, '', 'zitrone', 'abgeriebene Schale'),
      z(300, 'g', 'mehl'), z(1, 'Pck.', 'backpulver'), z(1, 'Prise', 'salz'), z(null, '', 'puderzucker'),
    ],
    schritte: [
      'Ofen auf 180 °C vorheizen. Eine Kranzform einfetten und bemehlen.',
      'Eier und Zucker 5 Minuten hell und schaumig schlagen.',
      'Öl, Milch und Zitronenschale dazurühren. Mehl, Backpulver und Salz dazusieben und kurz unterrühren.',
      'Teig in die Form füllen und ca. 40 Minuten backen (Stäbchenprobe).',
      'Kurz abkühlen lassen, stürzen und mit Puderzucker bestäuben.',
    ],
    tipp: 'Für eine Marmor-Variante ein Drittel des Teigs mit 2 EL Kakao mischen und spiralförmig einziehen.',
  }),
  rezept({
    id: 'sbrisolona', titel: 'Torta sbrisolona', untertitel: 'Mantuaner Mandel-Bröselkuchen',
    kueche: 'italien', gang: 'dessert', zeit: 60, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['gaeste', 'festlich'], saison: [], hauptzutat: 'suess', wiki: 'Sbrisolona', emoji: '🥮',
    portionen: 10,
    zutaten: [
      z(150, 'g', 'mehl'), z(100, 'g', 'polenta', 'fein'), z(150, 'g', 'mandeln_ganz', 'grob gehackt'), z(150, 'g', 'zucker'),
      z(150, 'g', 'butter', 'kalt'), z(1, '', 'eier', 'nur Eigelb'), z(1, '', 'zitrone', 'abgeriebene Schale'), z(1, 'Pck.', 'vanillezucker'),
    ],
    schritte: [
      'Ofen auf 180 °C vorheizen. Springform (26 cm) mit Backpapier auslegen.',
      'Mehl, Polenta, Mandeln (einige ganze zurückbehalten), Zucker, Vanillezucker und Zitronenschale mischen.',
      'Butter in Stücken dazugeben und mit dem Eigelb zwischen den Fingern zu groben Streuseln reiben.',
      'Streusel locker in die Form streuen, nicht andrücken. Ganze Mandeln darauf verteilen.',
      'Ca. 40 Minuten goldbraun backen. Auskühlen lassen und in unregelmässige Stücke brechen – nicht schneiden.',
    ],
  }),
  rezept({
    id: 'granita-limone', titel: 'Granita al limone', untertitel: 'sizilianisches Zitronen-Eis',
    kueche: 'italien', gang: 'dessert', zeit: 240, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['gaeste', 'kinder'], saison: ['sommer'], hauptzutat: 'suess', wiki: 'Granita', emoji: '🍋',
    zutaten: [
      z(5, 'dl', 'wasser'), z(150, 'g', 'zucker'), z(4, '', 'zitrone', 'Saft und Schale von 1 Zitrone'), z(null, '', 'minze', 'zum Garnieren'),
    ],
    schritte: [
      'Wasser, Zucker und Zitronenschale aufkochen, bis sich der Zucker aufgelöst hat. Auskühlen lassen.',
      'Zitronensaft dazugeben, durch ein Sieb in eine flache Metallform giessen.',
      'In den Tiefkühler stellen und alle 30 Minuten mit einer Gabel durchkratzen, bis eine körnige Eismasse entsteht (ca. 3–4 Stunden).',
      'In gekühlten Gläsern mit Minze servieren – in Sizilien gerne mit einer Brioche zum Frühstück.',
    ],
  }),
  rezept({
    id: 'struffoli', titel: 'Struffoli', untertitel: 'neapolitanische Honigbällchen zu Weihnachten',
    kueche: 'italien', gang: 'dessert', zeit: 75, aktiv: 50, schwierigkeit: 2,
    anlaesse: ['festlich', 'kinder'], saison: ['winter'], hauptzutat: 'suess', wiki: 'Struffoli', emoji: '🍯',
    portionen: 8,
    zutaten: [
      gruppe('Teig', z(300, 'g', 'mehl'), z(3, '', 'eier'), z(30, 'g', 'zucker'), z(40, 'g', 'butter', 'weich'), z(1, 'Prise', 'salz'),
        z(1, '', 'orange', 'abgeriebene Schale'), z(1, 'EL', 'rum', 'nach Belieben')),
      z(1, 'l', 'oel', 'zum Frittieren'), z(250, 'g', 'honig'), z(50, 'g', 'orangeat'), z(null, '', 'zuckerstreusel', 'bunt'),
    ],
    schritte: [
      'Alle Teigzutaten zu einem glatten, weichen Teig kneten. 30 Minuten ruhen lassen.',
      'Teig in Stücke teilen, zu fingerdicken Rollen formen und in kichererbsengrosse Stücke schneiden.',
      'Öl auf 175 °C erhitzen und die Bällchen portionenweise 2 Minuten goldgelb frittieren. Auf Haushaltpapier abtropfen lassen.',
      'Honig in einer grossen Pfanne flüssig werden lassen. Pfanne vom Herd nehmen, Struffoli und Orangeat darin wenden.',
      'Auf einer Platte zu einem Kranz oder Berg formen und mit Zuckerstreuseln dekorieren. Auskühlen lassen.',
    ],
  }),
  rezept({
    id: 'torta-ricotta', titel: 'Torta di ricotta', untertitel: 'Ricottakuchen mit Zitrone',
    kueche: 'italien', gang: 'dessert', zeit: 75, aktiv: 20, schwierigkeit: 1,
    anlaesse: ['gaeste', 'alltag'], saison: ['fruehling'], hauptzutat: 'suess', wiki: 'Ricotta', emoji: '🍰',
    portionen: 10,
    zutaten: [
      z(750, 'g', 'ricotta'), z(150, 'g', 'zucker'), z(4, '', 'eier'), z(2, '', 'zitrone', 'abgeriebene Schale und 2 EL Saft'),
      z(40, 'g', 'maizena'), z(1, 'Pck.', 'vanillezucker'), z(1, 'Prise', 'salz'), z(null, '', 'puderzucker'),
    ],
    schritte: [
      'Ofen auf 170 °C vorheizen. Springform (24 cm) mit Backpapier auslegen.',
      'Ricotta durch ein Sieb streichen und mit Zucker, Vanillezucker und Salz glatt rühren.',
      'Eier einzeln dazurühren, Zitronenschale, Saft und Maizena untermischen.',
      'Masse in die Form füllen und 50–55 Minuten backen, bis sie in der Mitte gerade fest ist.',
      'Im ausgeschalteten Ofen bei offener Tür auskühlen lassen, kühl stellen und mit Puderzucker bestäuben.',
    ],
  }),
  rezept({
    id: 'pesche-ripiene', titel: 'Pesche ripiene', untertitel: 'gefüllte Pfirsiche mit Amaretti aus dem Ofen',
    kueche: 'italien', gang: 'dessert', zeit: 45, aktiv: 15, schwierigkeit: 1,
    anlaesse: ['gaeste'], saison: ['sommer'], hauptzutat: 'suess', wiki: 'Pfirsich', emoji: '🍑',
    zutaten: [
      z(4, '', 'pfirsiche', 'reif, halbiert, entsteint'), z(80, 'g', 'amaretti', 'zerbröselt'), z(1, '', 'eier', 'nur Eigelb'),
      z(1, 'EL', 'kakao'), z(2, 'EL', 'zucker'), z(30, 'g', 'butter'), z(1, 'dl', 'weisswein', 'süss, oder Marsala'),
    ],
    schritte: [
      'Ofen auf 180 °C vorheizen. Mit einem Löffel etwas Fruchtfleisch aus den Pfirsichhälften lösen und hacken.',
      'Fruchtfleisch mit Amaretti, Eigelb, Kakao, Zucker und der Hälfte der Butter mischen.',
      'Pfirsichhälften in eine Form setzen und mit der Masse füllen. Restliche Butter in Flocken darauf verteilen.',
      'Wein in die Form giessen und 25–30 Minuten backen. Lauwarm mit etwas Schmorsaft oder Vanilleglace servieren.',
    ],
  }),
];
