# Satser per oppgave i RIGOR Kalkyle

I Detaljert åpner «Satser» på en oppgave felt for **timekostnad før påslag**, arbeidspåslag og materialpåslag. Tomme felt arver prosjektets satser; 0 er en aktiv overstyring. «Bruk prosjektsatser» fjerner overstyringene. «Satser for valgte» på et element setter eller fjerner overstyring på alle inkluderte oppgaver i elementet. Bortvalgte oppgaver endres ikke. Tilbehørsposter kan ha eget materialpåslag.

Timekostnad på en oppgave er allerede en kostnadssats, ikke grunnlønn. Den får derfor ikke prosjektets direkte/indirekte kostnader eller faktureringsgrad en gang til. Arbeid = timer × timekostnad × (1 + arbeidspåslag / 100). Materiale = materialkostnad × (1 + materialpåslag / 100). MVA behandles som før.

Postene lagres med prosjektet. Prosjekter uten overstyringer beholder gamle beløp. Intern PDF viser postens effektive satser når de er overstyrt; tilbudet viser salgsbeløp uten interne satser. Salgs-CSV bruker oppgavens faktiske timepris til kunden.
