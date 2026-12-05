// Detail texts behind the six capability tiles of a service page (Simeon 05.12.2026): the tile shows
// icon and title, the pop-up explains. The pop-up must never scroll, so short body + detail stay
// under 650 characters. Facts come from the same page's copy; one entry per tile, in tile order.
import type { LandingSlug } from './landingSlugs'

export const DETAIL_MAX = 650

export const DETAILS: Partial<Record<LandingSlug, { en: string[]; de: string[] }>> = {
  'managed-soc': {
    de: [
      'Unser 24/7 Security Monitoring läuft auf einem selbst betriebenen SIEM: Wazuh sammelt die Ereignisse von Servern, Endpunkten und Cloud-Konten, OpenSearch korreliert sie. Agenten ordnen jeden Alarm nach Asset und Schweregrad ein und sortieren Fehlalarme früh aus, sodass Angriffserkennung auch nachts und am Wochenende greift.',
      'Incident Response heißt bei uns: Alert Triage, Eindämmung und Eskalation an den zuständigen Engineer. Wiederkehrende Schritte laufen automatisiert ab, wie es SOAR beschreibt. Nach dem Vorfall folgen Root Cause Analysis, Forensik und Lessons Learned, und das stützt auch Ihre Meldepflichten nach NIS2.',
      'Schwachstellenbehebung endet bei uns im Repository. Innerhalb von 24 Stunden erhalten Ihre Entwickler den Patch oder eine Anleitung, prüfen die Änderung und spielen sie selbst ein. Jeder Fund ist nach CWE, CAPEC und MITRE ATT&CK eingeordnet, damit Ursache und Angriffsweg nachvollziehbar bleiben.',
      'Compliance Monitoring entsteht aus dem laufenden Betrieb: Vorfälle, Behebungen und Retests werden zu Nachweisen für NIS2, Kundenfragebögen und die Cyberversicherung. Auditoren erhalten eine eigene Rolle im Portal, und ein monatlicher Statusbericht zeigt Geschäftsführung und IT-Leitung denselben Stand.',
      'Ihr externes Security-Team aus Graz betreibt Threat Hunting nach Indicators of Compromise, pflegt Erkennungsregeln per Detection Engineering und misst Detection Coverage und Mean Time to Detect. So wächst das Wissen über Ihre Umgebung mit jedem Einsatz, ohne Übergaben an wechselnde Dienstleister.',
      'White Label SOC für MSPs und IT-Dienstleister in Österreich, Deutschland und der Schweiz: Sie erweitern Ihr Portfolio um Managed Detection and Response, ohne ein eigenes Security Operations Center mit Schichtbetrieb aufzubauen. Jeder Ihrer Mandanten bleibt sauber getrennt.',
    ],
    en: [
      'Our 24/7 security monitoring runs on a SIEM we operate ourselves: Wazuh collects events from servers, endpoints and cloud accounts, OpenSearch correlates them. Agents rank every alert by asset and severity and filter false positives early, so threat detection also works at night and on weekends.',
      'Incident response here means alert triage, containment and escalation to the engineer in charge. Recurring steps run automatically in the way SOAR describes. Root cause analysis, forensics and lessons learned follow each incident, which also supports your NIS2 reporting duties.',
      'Vulnerability remediation ends in your repository. Within 24 hours your developers receive the patch or a guide, review the change and apply it themselves. Each finding is mapped to CWE, CAPEC and MITRE ATT&CK, so root cause and attack path stay traceable.',
      'Compliance monitoring grows out of daily operations: incidents, fixes and retests become evidence for NIS2, customer security questionnaires and cyber insurance. Auditors get their own role in the portal, and a monthly status report shows management and IT the same picture.',
      'Your external security team in Graz runs threat hunting for indicators of compromise, maintains rules through detection engineering and tracks detection coverage and mean time to detect. Knowledge of your environment grows with every case, with no handovers between changing vendors.',
      'White label SOC for MSPs and IT service providers in Austria, Germany and Switzerland: you add managed detection and response to your portfolio without building your own security operations center with shift coverage. Each of your tenants stays cleanly separated.',
    ],
  },
}
