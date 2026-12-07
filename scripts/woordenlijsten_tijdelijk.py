# Tijdelijke inhoud voor de woordenlijsten, voorlopig samengesteld (niet uit Van Dale overgenomen).
# Moet nog vervangen worden door de definitieve lijsten van de vakgroep.
INTRO = ("⚠️ Tijdelijke inhoud: deze lijst is voorlopig samengesteld en nog niet nagekeken. "
         "Ze moet nog vervangen worden door de definitieve woordenlijst.")

HET_WOORDEN = """huis kind boek werk geld water brood eten land jaar uur woord raam bed bord glas mes ei
fruit vlees meisje station ziekenhuis museum café restaurant hotel park plein dorp gebouw kantoor
feest spel lied verhaal nieuws weer leven gezin lichaam hoofd oog oor been haar hart gezicht
papier potlood schrift woordenboek examen diploma onderwijs probleem antwoord plan doel resultaat
voorbeeld deel stuk begin einde moment weekend programma nummer adres bericht formulier document
paspoort ticket abonnement contract salaris beroep bedrijf product artikel cadeau hemd dier paard
varken schaap konijn bos strand eiland zand gras licht vuur geluid gesprek gevoel zwembad""".split()

LISTS = {
    "voorzetsel-a1": [
        "in (plaats)", "op (plaats)", "onder (plaats)", "boven (plaats)", "naast (plaats)", "voor (plaats)",
        "achter (plaats)", "tussen (plaats)", "bij (plaats)", "tegen (plaats)", "aan (plaats)", "binnen (plaats)",
        "buiten (plaats)",
        "om (tijd: om 8 uur)", "op (tijd: op maandag)", "in (tijd: in mei)", "na (tijd)", "voor (tijd)",
        "tot (tijd)", "vanaf (tijd)", "sinds (tijd)", "tijdens (tijd)",
        "naar (richting)", "door (richting)", "langs (richting)", "over (richting)", "uit (richting)",
        "van (richting)", "rond (richting)", "via (richting)",
        "met (andere)", "zonder (andere)", "voor (andere: een cadeau voor jou)", "van (andere: van mij)",
        "over (andere: een boek over dieren)", "per (andere)", "behalve (andere)", "als (andere: als leraar)",
    ],
    "voorzetsel-a2": [
        "tegenover (plaats)", "rond (plaats)", "om (plaats: om de hoek)", "langs (plaats)", "bij (plaats)",
        "binnen (tijd: binnen een uur)", "gedurende (tijd)", "rond (tijd: rond 5 uur)", "tegen (tijd: tegen de avond)",
        "omstreeks (tijd)", "richting (richting)", "naartoe (richting: naar school toe)", "tot aan (richting)",
        "door (andere: gemaakt door)", "volgens (andere)", "dankzij (andere)", "zonder (andere)",
        "in plaats van (andere)", "ondanks (andere)",
    ],
    "voorzetsel-b1": [
        "door (oorzaak: door de regen)", "wegens (reden)", "vanwege (reden)", "dankzij (oorzaak, positief)",
        "uit (reden: uit angst)", "voor (doel: voor de veiligheid)", "met (middel: met de trein)",
        "door middel van (middel)", "per (middel: per post)", "via (middel: via e-mail)",
        "omtrent (= over, ongeveer)", "qua (= wat betreft)", "volgens (= naar de mening van)", "zonder",
        "staan (positie: Het boek staat in de kast.)", "liggen (positie: De sleutel ligt op tafel.)",
        "zitten (positie: Het geld zit in mijn tas.)", "hangen (positie: De jas hangt aan de kapstok.)",
    ],
    "bijwoord-a2": [
        "hier (plaats)", "daar (plaats)", "boven (plaats)", "beneden (plaats)", "binnen (plaats)", "buiten (plaats)",
        "overal (plaats)", "ergens (plaats)", "nergens (plaats)",
        "nu (tijd)", "straks (tijd)", "vandaag (tijd)", "morgen (tijd)", "gisteren (tijd)", "vroeger (tijd)",
        "later (tijd)", "toen (tijd)", "al (tijd)", "nog (tijd)",
        "waar (vragend)", "wanneer (vragend)", "hoe (vragend)", "waarom (vragend)", "hoeveel (vragend)", "hoelang (vragend)",
        "misschien (modaliteit)", "zeker (modaliteit)", "natuurlijk (modaliteit)", "graag (modaliteit)",
        "altijd (frequentie)", "vaak (frequentie)", "soms (frequentie)", "nooit (frequentie)", "meestal (frequentie)",
        "heel (graad)", "erg (graad)", "te (graad)", "een beetje (graad)", "bijna (graad)", "helemaal (graad)",
        "snel (hoedanigheid)", "langzaam (hoedanigheid)", "goed (hoedanigheid)", "samen (hoedanigheid)", "alleen (hoedanigheid)",
        "niet (ontkenning)", "ook niet (ontkenning)", "helemaal niet (ontkenning)",
    ],
    "bijwoord-b1": [
        "elders (plaats)", "vooraan (plaats)", "achteraan (plaats)", "omhoog (plaats)", "omlaag (plaats)",
        "onlangs (tijd)", "intussen (tijd)", "binnenkort (tijd)", "voortaan (tijd)", "sindsdien (tijd)",
        "meteen (tijd)", "onmiddellijk (tijd)", "eerst (tijd)", "daarna (tijd)", "ten slotte (tijd)",
        "eigenlijk (modaliteit)", "waarschijnlijk (modaliteit)", "wellicht (modaliteit)", "blijkbaar (modaliteit)",
        "helaas (modaliteit)", "gelukkig (modaliteit)",
        "regelmatig (frequentie)", "af en toe (frequentie)", "dikwijls (frequentie)", "telkens (frequentie)",
        "steeds (frequentie)", "zelden (frequentie)",
        "vrij (graad)", "tamelijk (graad)", "nauwelijks (graad)", "ongeveer (graad)", "zeer (graad)",
        "zorgvuldig (hoedanigheid)", "plots (hoedanigheid)", "toevallig (hoedanigheid)",
        "daarom (verband)", "toch (verband)", "bovendien (verband)", "echter (verband)", "namelijk (verband)",
    ],
    "lidwoord-b1": [f"het {w}" for w in HET_WOORDEN],
    "onbepaald-vnw-a1": [
        "ieder (bijvoeglijk: ieder kind)", "iedere (bijvoeglijk: iedere dag)", "elk (bijvoeglijk: elk huis)",
        "elke (bijvoeglijk: elke week)", "ieder (zelfstandig)", "elk (zelfstandig)", "alles", "wat (Ik zie wat.)",
        "wie (Wie wil, mag komen.)", "allemaal",
    ],
    "onbepaald-vnw-a2": [
        "iedereen", "iemand", "niemand", "iets", "niets", "men", "alle", "ander(e)", "zo'n", "zulk(e)",
        "iets anders", "niemand anders", "wie dan ook", "wat dan ook",
    ],
    "tw-a2": [
        "duizend (1000)", "tweeduizend (2000)", "tienduizend (10.000)", "honderdduizend (100.000)",
        "een miljoen (1.000.000)", "een miljard (1.000.000.000)",
        "negentienhonderd negentig (jaartal 1990)", "tweeduizend zesentwintig (jaartal 2026)",
        "tien euro vijftig (bedrag)", "anderhalve liter (maat)", "kwart over drie (tijd)",
        "dubbel (veelvoud)", "tweemaal (veelvoud)", "driemaal (veelvoud)", "tweevoudig (veelvoud)", "drievoudig (veelvoud)",
        "een paar (onbepaald)", "enige (onbepaald)", "genoeg (onbepaald)", "sommige (onbepaald)",
        "veel (onbepaald)", "wat (onbepaald)", "weinig (onbepaald)",
        "enkele (onbepaald)", "geen (onbepaald)", "menige (onbepaald)", "verscheidene (onbepaald)",
        "verschillende (onbepaald)", "zat (onbepaald, spreektaal)",
    ],
    "tw-b1": [
        "al(le)", "allerlei", "beide", "elk(e)", "enig(e)", "enkele", "evenveel", "genoeg", "geen", "heel wat",
        "menig(e)", "meer", "meeste", "minder", "minste", "sommige(n)", "talloze", "tal van", "te veel",
        "te weinig", "verscheidene", "verschillende", "veel", "velen (zelfstandig, personen)", "wat", "weinig",
        "weinigen (zelfstandig, personen)", "zoveel",
    ],
    "voegwoord-b1": [
        "en", "of", "maar", "want", "dus", "noch", "doch", "alsook", "zowel … als", "en … en", "of … of",
        "ofwel … ofwel", "hetzij … hetzij", "niet alleen … maar ook", "noch … noch",
    ],
    "scheidbare-ww-b1": [
        "aankomen – ik kom aan", "afspreken – ik spreek af", "binnenkomen – ik kom binnen", "inschrijven – ik schrijf in",
        "invullen – ik vul in", "meebrengen – ik breng mee", "meedoen – ik doe mee", "meenemen – ik neem mee",
        "nadenken – ik denk na", "opbellen – ik bel op", "ophalen – ik haal op", "opruimen – ik ruim op",
        "opstaan – ik sta op", "terugkomen – ik kom terug", "uitgaan – ik ga uit", "uitleggen – ik leg uit",
        "uitnodigen – ik nodig uit", "voorstellen – ik stel voor", "weggaan – ik ga weg", "schoonmaken – ik maak schoon",
        "begrijpen (niet scheidbaar)", "beloven (niet scheidbaar)", "betalen (niet scheidbaar)",
        "bezoeken (niet scheidbaar)", "gebruiken (niet scheidbaar)", "herhalen (niet scheidbaar)",
        "ontmoeten (niet scheidbaar)", "ontvangen (niet scheidbaar)", "vergeten (niet scheidbaar)",
        "verkopen (niet scheidbaar)", "vertellen (niet scheidbaar)", "vertalen (niet scheidbaar)",
    ],
    "sterke-ww-a2": [
        "blijven – bleef – gebleven", "drinken – dronk – gedronken", "eten – at – gegeten", "geven – gaf – gegeven",
        "helpen – hielp – geholpen", "kijken – keek – gekeken", "komen – kwam – gekomen", "krijgen – kreeg – gekregen",
        "lezen – las – gelezen", "liggen – lag – gelegen", "lopen – liep – gelopen", "nemen – nam – genomen",
        "rijden – reed – gereden", "roepen – riep – geroepen", "schrijven – schreef – geschreven",
        "slapen – sliep – geslapen", "spreken – sprak – gesproken", "vallen – viel – gevallen",
        "vergeten – vergat – vergeten", "vinden – vond – gevonden", "weten – wist – geweten",
        "worden – werd – geworden", "zingen – zong – gezongen", "zitten – zat – gezeten",
        "zwemmen – zwom – gezwommen", "brengen – bracht – gebracht (onregelmatig)", "denken – dacht – gedacht (onregelmatig)",
        "kopen – kocht – gekocht (onregelmatig)", "zoeken – zocht – gezocht (onregelmatig)", "kunnen – kon – gekund (onregelmatig)",
        "zeggen – zei – gezegd (onregelmatig)", "vragen – vroeg – gevraagd (onregelmatig)",
    ],
    "sterke-ww-b1": [
        "beginnen – begon – begonnen", "bieden – bood – geboden", "bijten – beet – gebeten", "breken – brak – gebroken",
        "buigen – boog – gebogen", "dragen – droeg – gedragen", "genieten – genoot – genoten", "grijpen – greep – gegrepen",
        "hangen – hing – gehangen", "houden – hield – gehouden", "kiezen – koos – gekozen", "klimmen – klom – geklommen",
        "laten – liet – gelaten", "lijken – leek – geleken", "liegen – loog – gelogen", "meten – mat – gemeten",
        "schieten – schoot – geschoten", "schijnen – scheen – geschenen", "sluiten – sloot – gesloten",
        "snijden – sneed – gesneden", "springen – sprong – gesprongen", "steken – stak – gestoken",
        "stelen – stal – gestolen", "sterven – stierf – gestorven", "trekken – trok – getrokken",
        "verbieden – verbood – verboden", "verdwijnen – verdween – verdwenen", "verliezen – verloor – verloren",
        "vliegen – vloog – gevlogen", "vriezen – vroor – gevroren", "wegen – woog – gewogen",
        "winnen – won – gewonnen", "wijzen – wees – gewezen",
    ],
}
