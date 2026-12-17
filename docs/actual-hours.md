# Utførte timer og eget grunntidsbibliotek

Åpne et lagret prosjekt og velg **Timepris & påslag → Utførte timer og eget grunntidsbibliotek**. Velg en aktiv arbeidsoppgave og angi faktisk utført mengde, personarbeidstimer og referanse til timelisten. For flere poster: last ned prosjektets CSV-mal, fjern rader som ikke skal oppdateres, og importer. En fil med ukjent, ugyldig eller duplisert post avvises samlet. Registreringene endrer ikke kalkylen.

Planlagt tid fryses ved første registrering, slik at en senere endring av kalkylen ikke visker ut avviket. Planlagt mengde fryses også, og planlagte timer skaleres lineært til utført mengde før avvik beregnes. Bare poster med registrert plan og faktisk tid summeres i avviksoversikten. Planlagt og utført arbeid må ha samme omfang for at avviket skal kunne tolkes. Observasjoner med annet omfang eller vanskelighetsgrad er ikke direkte sammenlignbare.

Observerte timer per enhet kan gjennomgås og redigeres før **Godkjenn og lagre i eget bibliotek**. Det opprettes ingen ferdige normtider eller Svenn-data. Biblioteket brukes bare etter en eksplisitt handling i valgt prosjekt og kan eksporteres til vanlig CSV. Eksisterende manuell tid og prosjektets tidsfaktorer beholdes; kalibrer en grunnverdi for normal utførelse før den brukes sammen med disse faktorene. Registreringen er ikke timeliste eller lønnsgrunnlag.

Data er lokale, kontoavgrensede og deles ikke mellom enheter. Utførte timer knyttes til prosjekt-ID og post-ID, ikke bare navn eller oppgavenøkkel. Samme oppgavenøkkel kan brukes i flere prosjekter uten å dele registrerte timer. Ved endring av større arbeidsomfang, bruk en ny kalkylepost for å registrere en ny observasjon.
