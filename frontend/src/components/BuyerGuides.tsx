import { useEffect, type CSSProperties } from 'react'
import { IconArrowRight, IconBook, IconBuilding, IconChecklist, IconCode, IconDeviceDesktopAnalytics, IconFlask, IconLock, IconMessageQuestion, IconRadar, IconShieldCheck, IconUsers } from '@tabler/icons-react'
import { DEMO_START_URL, addDemoFrom } from '../lib/demoInstance'
import { FaqItem } from './FaqItem'
import { ServiceCapabilityCards } from './ServiceCapabilityCards'
import { Reveal } from './sections/shared'
import { localePath, type LandingLocale } from './landingPages'
import { breadcrumbJsonLd, faqPageJsonLd, upsertJsonLd } from '../lib/structuredData'
import { faqPlain } from '../lib/faqText'
import { ib2 } from '../lib/iconTone'

type BuyerSlug = 'compare' | 'onboarding'
type GuideCard = [title: string, summary: string, detail?: string]
type EntryPathCard = { title: string; summary: string; cta: string; href: string; icon: number; tag?: string }
type GuideSection = { heading: string; paragraphs: string[]; cards?: GuideCard[]; entryPath?: EntryPathCard[]; afterCardsHeading?: string; afterCards?: string[]; cta?: 'access' | 'demo' }
type GuideContent = {
  title: string; description: string; label: string; h1: string; lead: string
  sectionHeading: string; cards: GuideCard[]
  proseHeading: string; prose: string[]
  stepsHeading: string; steps: GuideCard[]
  entryPath?: EntryPathCard[]
  adoptionHeading?: string; adoptionCopy?: string[]
  gettingStartedHeading?: string; gettingStartedSteps?: GuideCard[]
  gettingStartedCopy?: string[]
  bridgeHeading?: string; bridge?: string[]
  choiceHeading: string; choices: GuideCard[]
  faqHeading: string; faq: [string, string][]
  cta: string
}

const GUIDE: Record<BuyerSlug, Record<LandingLocale, GuideContent>> = {
  compare: {
    en: {
      title: 'Compare Security Providers and Services · RFI-IRFOS',
      description: 'Compare security testing, endpoint protection, managed SOC, remediation and compliance support. See where RFI-IRFOS fits alongside your current tools.',
      label: 'Compare',
      h1: 'Choose the security support your team actually needs',
      lead: 'Security products solve different problems. RFI-IRFOS combines endpoint sensing and prevention, investigation across connected sources, human incident response and engineering-led remediation. Use this guide to compare the work, boundaries and evidence behind each option.',
      sectionHeading: 'What RFI-IRFOS brings to the engagement',
      cards: [
        ['Endpoint sensing and prevention', 'Our Managed SOC includes its own endpoint sensing and prevention capability. When active attack activity is detected, the prevention layer can block or contain it while the wider investigation continues.', 'Endpoint Detection and Response (EDR) depends on what the sensor can observe and which actions its policy allows. During onboarding, we agree covered endpoints, response authority and any exclusions. Existing endpoint protection can remain in place, with responsibilities documented so response controls do not conflict.'],
        ['Signals across your environment', 'The SOC combines its endpoint view with customer-authorized telemetry from security, identity, network, cloud and infrastructure tools. Wazuh is one of many possible sources, not the whole platform.', 'Integrations have different data and action boundaries. Some supply alerts, others provide inventory or configuration evidence. We record what each source sends, which permissions it needs and whether it can trigger an operational action; a read-only connector contributes context without changing the source system.'],
        ['Investigation with context', 'Agents correlate signals and connect findings to assets, attack paths and MITRE ATT&CK, CWE and CAPEC. Engineers investigate incidents and distinguish confirmed exposure from an isolated alert.', 'The investigation follows evidence across connected sources and documents the reasoning behind the assessment. An alert is not automatically treated as a confirmed compromise: the team checks relevant events, affected assets and plausible impact before recommending containment or remediation.'],
        ['Engineering through remediation', 'For software findings, engineers develop a code-level fix where the scope allows it. Delivery can be a patch, pull request or merge request, with retesting to verify the change.', 'The delivery method depends on repository access and the agreed engagement. Your team reviews and approves code changes. A retest checks whether the reported weakness is addressed; it does not imply that unrelated code or the whole application has been exhaustively re-audited.'],
        ['Evidence that carries forward', 'Investigation results, incidents, changes and retests can support compliance reviews, customer questionnaires and the Trust Center, subject to the service and evidence scope.', 'Evidence retains links to the relevant finding, affected asset, response and verification where those records are in scope. This gives security and compliance teams material to reuse in internal reviews and customer due diligence without presenting technical work as an independent certification.'],
        ['CrowdStrike Falcon telemetry', 'A customer-side adapter uses OAuth2 read-only access to retrieve open Falcon alerts and aggregated endpoint status. It forwards minimised observations to the SOC Portal; Falcon credentials and raw endpoint data stay in your environment. The connector does not perform host isolation, containment or other write actions.', 'The adapter runs in the customer environment and retrieves data through the CrowdStrike Alerts and Hosts APIs. Only selected, minimised observations are forwarded for central monitoring. Prevention and containment remain the responsibility of separately authorised endpoint controls; this Falcon integration itself is read-only.'],
      ],
      proseHeading: 'RFI-IRFOS as technology developer, cybersecurity provider and research organisation',
      prose: [
        'RFI-IRFOS develops cybersecurity technology, delivers security services and conducts applied research. Its technology portfolio includes AgentOS, DINGIR and NYX, supported by proprietary research infrastructure that combines agent-based analysis, security telemetry, knowledge graphs and human investigation. These capabilities are deployed across security testing, Managed SOC, security engineering and incident investigation, giving organisations access to technical assessment, continuous security monitoring and remediation capabilities.',
        'Through its Managed SOC, RFI operates endpoint sensing and prevention controls that can block or contain detected attack activity while security specialists investigate and coordinate incident response under defined service commitments.',
        'RFI also conducts independent technical investigations into software security, digital infrastructure and emerging technologies, producing reproducible findings, research publications and technical evidence. This work contributes to the continued development and evaluation of RFI\'s technology, methods and security capabilities.',
      ],
      stepsHeading: 'Compare the work from first signal to verified change',
      steps: [
        ['Prevent and detect', 'Endpoint prevention blocks attack activity when its controls identify it. Connected sources add context across identity, network, cloud and applications.', 'Prevention can act as soon as the relevant endpoint control detects behavior covered by its policy. The monitoring service also receives authorized telemetry from connected products, which helps place endpoint events in context. Coverage depends on deployed sensors, configured controls and available sources.'],
        ['Investigate and contain', 'Agents connect related signals. An engineer takes over incident response within the agreed one-hour commitment and coordinates containment and communication.', 'The response team validates what happened, identifies affected systems and follows the agreed escalation plan. Immediate blocking or containment may already be performed by an authorized prevention control; the one-hour commitment applies to human incident response, not a guarantee of full resolution.'],
        ['Repair and verify', 'When an incident exposes a code weakness, engineers deliver the agreed remediation and retest it. The one-hour response is not a promise that every incident is fully resolved in one hour.', 'For software findings in scope, remediation can be delivered as a patch or repository change for your team to review. Retesting records whether the change addresses the finding. Delivery timing and any dependencies are governed by the agreed service scope and SLA.'],
      ],
      bridgeHeading: 'What to assess when comparing providers',
      bridge: [
        'Endpoint protection and EDR provide visibility into device activity and enable security teams to detect and respond to endpoint threats. XDR extends detection and investigation across multiple security domains, while MDR adds continuous monitoring, threat investigation and managed response by security specialists. Security testing and vulnerability management address weaknesses across applications, infrastructure and configurations. Remediation closes the gap between identifying a vulnerability and correcting its underlying cause through code or configuration changes.',
        'Evaluating these capabilities requires a closer look at how each provider operates. Organisations should assess the security data sources covered, the depth of available telemetry, integration permissions, enabled prevention and response actions, incident ownership and escalation procedures, and the extent of remediation included in the service. They should also establish what technical evidence, investigation records and reporting are delivered. These factors determine the actual coverage, operational responsibilities and level of control provided by each solution.',
      ],
      choiceHeading: 'Choose by the outcome you need',
      choices: [
        ['A focused test', 'Choose penetration testing, an app audit, API testing or a cloud assessment when you need a bounded investigation with evidence and prioritized findings.', 'The engagement defines targets, permitted methods and exclusions before testing begins. Deliverables can include reproduced findings, impact context and prioritized recommendations. This suits teams evaluating a specific system or release without adding continuous monitoring.'],
        ['Changes in your code', 'Choose secure code review or vulnerability remediation when the goal is to turn confirmed weaknesses into reviewed changes and retests.', 'Engineers work against the affected code and document the proposed change. Depending on access and scope, you receive remediation guidance, a patch or a pull/merge request. Your team retains review and merge authority, and verification follows the agreed test conditions.'],
        ['Protection that keeps running', 'Choose Managed SOC when you need ongoing endpoint prevention, cross-source monitoring, incident response and remediation.', 'Managed SOC starts at €24,450 per year. The final price depends on covered systems, locations, cloud accounts and agreed service commitments. We define the exact scope, price and SLA in a written offer. Onboarding then documents coverage, integration permissions, escalation contacts and permitted actions before monitoring starts.'],
        ['Evidence for customers and auditors', 'Choose compliance automation and the Trust Center when you need control mapping, collected evidence and a customer-facing security view.', 'The platform can organize technical evidence against selected controls and present approved information to customers. The exact frameworks, evidence sources and public Trust Center content depend on your plan and configuration; this supports compliance work but does not confer certification.'],
        ['Assess AI applications and agents', 'Choose AI security testing to examine prompt injection, tool permissions, data access, MCP integrations and the controls around AI-assisted workflows.', 'Testing follows the application architecture and defined scope, including model interfaces, tools, data flows and human approvals. Results describe the tested paths and conditions so your team can prioritize changes to the agent, integration or surrounding application.'],
        ['Understand threats affecting your sector', 'Choose threat intelligence when you need researched reporting on relevant threat actors, campaigns and indicators, connected to the systems and assets in scope.', 'Reporting can help teams assess which activity matters to their environment and what to monitor or investigate. The work connects sourced threat observations with agreed assets and operational context; it does not replace endpoint prevention or incident response.'],
      ],
      faqHeading: 'Questions buyers ask before they choose',
      faq: [
        ['How does RFI-IRFOS differ from established cybersecurity providers?', 'RFI-IRFOS develops and operates cybersecurity technology across security testing, security operations and applied research. Its platform combines agent-based analysis, security telemetry, knowledge graphs and human-led investigation. The Managed SOC also operates RFI’s own endpoint sensor and prevention capability. When deployed prevention controls identify active attack activity, they can block or contain it while the engineer investigates under the agreed service scope and SLA.'],
        ['What does the RFI-IRFOS platform analyse?', 'Depending on the deployed service and available integrations, RFI analyses application code, software dependencies, APIs, infrastructure, configurations and security telemetry. Findings are correlated and investigated to establish technical context, potential impact and remediation priorities. The sources and analysis available for an engagement are documented in its scope.'],
        ['How are findings validated?', 'Automated analysis identifies potential security issues. RFI specialists investigate relevant findings, assess their technical validity and document supporting evidence. The resulting assessment distinguishes confirmed observations from hypotheses and unverified signals, with the evidence and limits of the assessment recorded.'],
        ['Does RFI-IRFOS provide remediation?', 'Yes. RFI provides engineering support for remediation within the agreed engagement scope. This can include technical guidance, code changes, patch proposals, pull requests and verification of implemented fixes. Delivery methods, repository access and approval requirements are defined for each engagement.'],
        ['Can RFI work with existing security infrastructure?', 'RFI supports integrations with selected security platforms and data sources. The SOC Portal provides a central environment for connected security observations. Integration capabilities depend on the provider, available APIs and configured access permissions; the scope records which data is retrieved and which actions, if any, are permitted.'],
        ['Does RFI-IRFOS replace existing EDR or XDR platforms?', 'RFI can operate alongside existing endpoint detection and response (EDR), extended detection and response (XDR) and other security products. Its integrations bring selected security observations into the RFI SOC Portal. Supported functions depend on each connector. For example, the CrowdStrike Falcon integration currently provides read-only access to open alerts and aggregated endpoint status information; it does not perform host isolation or other write actions.'],
        ['What does Managed SOC cost?', 'Managed SOC starts at €24,450 per year. The final price depends on covered systems, locations, cloud accounts and agreed service commitments. We define the exact scope, price and SLA in a written offer.'],
      ],
      cta: 'Compare plans and scope',
    },
    de: {
      title: 'Sicherheitsanbieter und Leistungen vergleichen · RFI-IRFOS',
      description: 'Vergleichen Sie Security Testing, Endpoint-Schutz, Managed SOC, Remediation und Compliance-Unterstützung. Sehen Sie, wie RFI-IRFOS Ihre vorhandenen Werkzeuge ergänzt.',
      label: 'Vergleich',
      h1: 'Wählen Sie die Sicherheitsleistung, die Ihr Team wirklich braucht',
      lead: 'Sicherheitsprodukte lösen unterschiedliche Aufgaben. RFI-IRFOS verbindet Endpoint-Sensorik und Prävention, Untersuchungen über angebundene Quellen, menschliche Incident Response und technische Behebung. Dieser Leitfaden vergleicht Leistungen, Grenzen und Nachweise.',
      sectionHeading: 'Was RFI-IRFOS in den Auftrag einbringt',
      cards: [
        ['Endpoint-Sensorik und Prävention', 'Unser Managed SOC umfasst eigene Endpoint-Sensorik und Prävention. Erkennt die Präventionsschicht einen aktiven Angriff, kann sie ihn blockieren oder eindämmen, während die Untersuchung weiterläuft.', 'Endpoint Detection and Response (EDR) hängt davon ab, was ein Sensor erfassen kann und welche Aktionen seine Richtlinie erlaubt. Beim Onboarding vereinbaren wir die erfassten Endpunkte, Reaktionsbefugnisse und Ausnahmen. Vorhandener Endpoint-Schutz kann bestehen bleiben; Zuständigkeiten werden so dokumentiert, dass sich Reaktionskontrollen nicht widersprechen.'],
        ['Signale aus Ihrer Umgebung', 'Das SOC verbindet die Endpoint-Sicht mit den von Ihnen freigegebenen Sicherheits-, Identitäts-, Netzwerk-, Cloud- und Infrastrukturquellen. Wazuh ist eine von vielen möglichen Quellen, nicht die gesamte Plattform.', 'Integrationen haben unterschiedliche Daten- und Aktionsgrenzen. Manche liefern Alerts, andere Inventar- oder Konfigurationsnachweise. Wir halten fest, welche Daten jede Quelle sendet, welche Berechtigungen sie benötigt und ob sie operative Aktionen auslösen kann. Ein schreibgeschützter Connector liefert Kontext, ohne das Quellsystem zu verändern.'],
        ['Untersuchung mit Kontext', 'Agenten korrelieren Signale und verbinden Befunde mit Assets, Angriffswegen sowie MITRE ATT&CK, CWE und CAPEC. Ingenieure untersuchen Vorfälle und unterscheiden bestätigte Exposition von einem isolierten Alarm.', 'Die Untersuchung folgt den Belegen über angebundene Quellen hinweg und dokumentiert die Begründung der Bewertung. Ein Alert gilt nicht automatisch als bestätigter Sicherheitsvorfall: Das Team prüft relevante Ereignisse, betroffene Assets und plausible Auswirkungen, bevor es Eindämmung oder Remediation empfiehlt.'],
        ['Technische Behebung', 'Bei Softwarebefunden entwickeln Ingenieure innerhalb des vereinbarten Umfangs einen Fix bis in den Code. Die Behebung kann als Patch, Pull Request oder Merge Request kommen und wird anschließend retestet.', 'Die Bereitstellung hängt vom Repository-Zugriff und vereinbarten Auftrag ab. Ihr Team prüft und genehmigt Code-Änderungen. Ein Retest prüft, ob die gemeldete Schwachstelle behoben wurde; er bedeutet nicht, dass nicht betroffener Code oder die gesamte Anwendung vollständig neu auditiert wurde.'],
        ['Nachweise für die nächsten Schritte', 'Untersuchungen, Vorfälle, Änderungen und Retests können Compliance-Prüfungen, Kundenfragebögen und das Trust Center unterstützen, jeweils im vereinbarten Leistungs- und Nachweisumfang.', 'Nachweise bleiben, soweit im Umfang enthalten, mit dem Befund, dem betroffenen Asset, der Reaktion und der Verifikation verknüpft. Sicherheits- und Compliance-Teams können dieses Material für interne Prüfungen und Kundenanfragen wiederverwenden, ohne technische Arbeit als unabhängige Zertifizierung darzustellen.'],
        ['CrowdStrike-Falcon-Telemetrie', 'Ein Adapter in Ihrer Umgebung nutzt OAuth2-Lesezugriff, um offene Falcon-Alerts und aggregierte Endpunkt-Statusdaten abzurufen. Er überträgt minimierte Beobachtungen an das SOC-Portal; Falcon-Zugangsdaten und rohe Endpunktdaten bleiben in Ihrer Umgebung. Der Connector führt keine Host-Isolation, Eindämmung oder andere Schreibaktionen aus.', 'Der Adapter läuft in Ihrer Umgebung und ruft Daten über die CrowdStrike Alerts- und Hosts-APIs ab. Nur ausgewählte, minimierte Beobachtungen werden zur zentralen Überwachung weitergeleitet. Prävention und Eindämmung bleiben separat freigegebenen Endpoint-Kontrollen vorbehalten; diese Falcon-Integration selbst ist schreibgeschützt.'],
      ],
      proseHeading: 'RFI-IRFOS als Technologieentwickler, Sicherheitsanbieter und Forschungsorganisation',
      prose: [
        'RFI-IRFOS entwickelt Cybersicherheitstechnologie, erbringt Sicherheitsleistungen und betreibt angewandte Forschung. Zum Technologieportfolio gehören AgentOS, DINGIR und NYX, unterstützt durch eine proprietäre Forschungsinfrastruktur, die agentenbasierte Analyse, Sicherheitstelemetrie, Wissensgraphen und menschliche Untersuchung verbindet. Diese Technologien kommen bei Security Testing, Managed SOC, Security Engineering und Incident-Untersuchungen zum Einsatz. So erhalten Organisationen Zugang zu technischer Prüfung, kontinuierlicher Sicherheitsüberwachung und Remediation.',
        'Im Managed SOC betreibt RFI Endpoint-Sensorik und Präventionskontrollen, die erkannte Angriffsaktivität blockieren oder eindämmen können, während Sicherheitsspezialisten untersuchen und die Incident Response gemäß definierten Leistungszusagen koordinieren.',
        'RFI führt außerdem unabhängige technische Untersuchungen zu Softwaresicherheit, digitaler Infrastruktur und neuen Technologien durch und erstellt reproduzierbare Befunde, Forschungspublikationen und technische Nachweise. Diese Arbeit trägt dazu bei, RFI-Technologie, Methoden und Sicherheitsleistungen weiterzuentwickeln und zu evaluieren.',
      ],
      stepsHeading: 'Vom ersten Signal bis zur geprüften Änderung vergleichen',
      steps: [
        ['Verhindern und erkennen', 'Endpoint-Prävention blockiert Angriffsaktivität, sobald die Kontrollen sie erkennen. Angebundene Quellen ergänzen den Kontext über Identität, Netzwerk, Cloud und Anwendungen.', 'Die Präventionsschicht kann handeln, sobald eine zuständige Endpoint-Kontrolle ein von ihrer Richtlinie erfasstes Verhalten erkennt. Der Überwachungsdienst erhält außerdem freigegebene Telemetrie angebundener Produkte und kann Endpunktereignisse dadurch besser einordnen. Die Abdeckung hängt von installierten Sensoren, konfigurierten Kontrollen und verfügbaren Quellen ab.'],
        ['Untersuchen und eindämmen', 'Agenten verbinden zusammenhängende Signale. Ein Ingenieur übernimmt die Incident Response innerhalb der vereinbarten Stunde und koordiniert Eindämmung und Kommunikation.', 'Das Reaktionsteam prüft den Vorfall, identifiziert betroffene Systeme und folgt dem vereinbarten Eskalationsplan. Eine freigegebene Präventionskontrolle kann bereits blockieren oder eindämmen; die Zusage von einer Stunde gilt für die menschliche Incident Response und nicht für eine garantierte vollständige Lösung.'],
        ['Beheben und verifizieren', 'Zeigt ein Vorfall eine Softwareschwachstelle, liefern Ingenieure die vereinbarte Behebung und retesten sie. Die Reaktion binnen einer Stunde bedeutet nicht, dass jeder Vorfall in einer Stunde vollständig gelöst ist.', 'Bei Softwarebefunden im vereinbarten Umfang kann die Behebung als Patch oder Repository-Änderung zur Prüfung bereitgestellt werden. Der Retest dokumentiert, ob die Änderung den Befund adressiert. Lieferzeit und Abhängigkeiten richten sich nach dem vereinbarten Leistungsumfang und SLA.'],
      ],
      bridgeHeading: 'Worauf Sie beim Anbietervergleich achten sollten',
      bridge: [
        'Endpoint-Schutz und EDR schaffen Sichtbarkeit über Aktivitäten auf Endgeräten und helfen Sicherheitsteams, Bedrohungen dort zu erkennen und darauf zu reagieren. XDR erweitert Erkennung und Untersuchung auf mehrere Sicherheitsbereiche. MDR ergänzt kontinuierliche Überwachung, Bedrohungsanalysen und eine verwaltete Reaktion durch Sicherheitsspezialisten. Security Testing und Vulnerability Management prüfen Schwachstellen in Anwendungen, Infrastruktur und Konfigurationen. Remediation schließt die Lücke zwischen dem Erkennen einer Schwachstelle und der Behebung ihrer Ursache im Code oder in der Konfiguration.',
        'Für den Vergleich zählt, wie jeder Anbieter diese Leistungen tatsächlich betreibt. Organisationen sollten prüfen, welche Sicherheitsdatenquellen abgedeckt sind, wie umfangreich die Telemetrie ist, welche Berechtigungen Integrationen erhalten, welche Präventions- und Reaktionsmaßnahmen aktiviert sind, wer für Incidents zuständig ist und wie Eskalationen ablaufen. Ebenso wichtig ist, welche Remediation zum Leistungsumfang gehört und welche technischen Nachweise, Untersuchungsprotokolle und Berichte geliefert werden. Daraus ergeben sich die tatsächliche Abdeckung, die betrieblichen Zuständigkeiten und der Kontrollumfang der jeweiligen Lösung.',
      ],
      choiceHeading: 'Wählen Sie nach dem Ergebnis, das Sie brauchen',
      choices: [
        ['Ein klar abgegrenzter Test', 'Penetrationstest, App-Audit, API-Test oder Cloud-Prüfung eignen sich für eine Untersuchung mit Belegen und priorisierten Befunden.', 'Vor Testbeginn vereinbaren wir Ziele, erlaubte Methoden und Ausschlüsse. Ergebnisse können reproduzierte Befunde, Risikokontext und priorisierte Empfehlungen enthalten. Das passt, wenn Ihr Team ein bestimmtes System oder Release untersuchen lassen möchte, ohne laufende Überwachung einzuführen.'],
        ['Änderungen an Ihrem Code', 'Secure Code Review oder Schwachstellenbehebung führen bestätigte Schwächen zu geprüften Änderungen und Retests.', 'Ingenieure arbeiten am betroffenen Code und dokumentieren die vorgeschlagene Änderung. Je nach Zugriff und Umfang erhalten Sie Remediation-Hinweise, einen Patch oder einen Pull/Merge Request. Ihr Team behält die Prüfung und Merge-Freigabe; die Verifikation folgt den vereinbarten Testbedingungen.'],
        ['Laufender Schutz', 'Managed SOC bietet laufende Endpoint-Prävention, quellenübergreifende Überwachung, Incident Response und Remediation.', 'Das Managed SOC startet bei 24.450 € pro Jahr. Der Endpreis richtet sich nach den überwachten Systemen, Standorten und Cloud-Konten sowie den vereinbarten Servicezusagen. Umfang, Preis und SLA halten wir in einem schriftlichen Angebot fest. Beim Onboarding dokumentieren wir außerdem Abdeckung, Integrationsberechtigungen, Eskalationskontakte und zulässige Maßnahmen, bevor die Überwachung startet.'],
        ['Nachweise für Kunden und Prüfer', 'Compliance-Automatisierung und Trust Center verbinden Kontrollzuordnung und Nachweissammlung mit einer Sicherheitsansicht für Ihre Kunden.', 'Die Plattform kann technische Nachweise ausgewählten Kontrollen zuordnen und freigegebene Informationen Kunden bereitstellen. Frameworks, Quellen und öffentliche Trust-Center-Inhalte hängen von Tarif und Konfiguration ab. Das unterstützt Compliance-Arbeit, verleiht aber keine Zertifizierung.'],
        ['KI-Anwendungen und Agenten prüfen', 'AI-Security-Tests untersuchen Prompt Injection, Tool-Berechtigungen, Datenzugriff, MCP-Integrationen und Kontrollen rund um KI-gestützte Abläufe.', 'Der Test richtet sich nach Architektur und vereinbartem Umfang, einschließlich Modellschnittstellen, Tools, Datenflüssen und menschlichen Freigaben. Die Ergebnisse beschreiben geprüfte Pfade und Bedingungen, damit Ihr Team Änderungen am Agenten, an der Integration oder an der umgebenden Anwendung priorisieren kann.'],
        ['Bedrohungen für Ihre Branche verstehen', 'Threat Intelligence liefert recherchierte Berichte zu relevanten Angreifern, Kampagnen und Indikatoren und ordnet sie den vereinbarten Systemen und Assets zu.', 'Die Berichte helfen einzuschätzen, welche Aktivitäten für Ihre Umgebung relevant sind und was überwacht oder untersucht werden sollte. Recherchierte Bedrohungsinformationen werden mit vereinbarten Assets und operativem Kontext verbunden; sie ersetzen weder Endpoint-Prävention noch Incident Response.'],
      ],
      faqHeading: 'Fragen, die Käufer vor der Entscheidung stellen',
      faq: [
        ['Wie unterscheidet sich RFI-IRFOS von etablierten Cybersicherheitsanbietern?', 'RFI-IRFOS entwickelt und betreibt Cybersicherheitstechnologie für Security Testing, Sicherheitsbetrieb und angewandte Forschung. Die Plattform verbindet agentenbasierte Analyse, Sicherheitstelemetrie, Wissensgraphen und menschliche Untersuchungen. Zum Managed SOC gehören außerdem ein eigener Endpoint-Sensor und Prävention. Erkennt eine aktivierte Präventionskontrolle einen aktiven Angriff, kann sie ihn blockieren oder eindämmen, während Ingenieure gemäß dem vereinbarten Leistungsumfang und SLA untersuchen.'],
        ['Was analysiert die RFI-IRFOS-Plattform?', 'Je nach eingesetztem Dienst und verfügbaren Integrationen analysiert RFI Anwendungscode, Softwareabhängigkeiten, APIs, Infrastruktur, Konfigurationen und Sicherheitstelemetrie. Befunde werden korreliert und untersucht, um technischen Kontext, mögliche Auswirkungen und Remediation-Prioritäten zu bestimmen. Verfügbare Quellen und Analysen werden im Auftragsumfang dokumentiert.'],
        ['Wie werden Befunde verifiziert?', 'Automatisierte Analysen identifizieren mögliche Sicherheitsprobleme. RFI-Fachleute untersuchen relevante Befunde, bewerten ihre technische Validität und dokumentieren Belege. Die Bewertung unterscheidet bestätigte Beobachtungen von Hypothesen und ungeprüften Signalen; Belege und Grenzen der Untersuchung werden festgehalten.'],
        ['Bietet RFI-IRFOS Remediation an?', 'Ja. RFI unterstützt die technische Behebung im vereinbarten Leistungsumfang. Dazu können technische Hinweise, Code-Änderungen, Patch-Vorschläge, Pull Requests und die Verifikation umgesetzter Fixes gehören. Bereitstellung, Repository-Zugriff und Freigaben werden für jeden Auftrag festgelegt.'],
        ['Kann RFI mit vorhandener Sicherheitsinfrastruktur arbeiten?', 'RFI unterstützt Integrationen mit ausgewählten Sicherheitsplattformen und Datenquellen. Das SOC-Portal stellt eine zentrale Umgebung für angebundene Sicherheitsbeobachtungen bereit. Die Funktionen hängen vom Anbieter, den verfügbaren APIs und den konfigurierten Zugriffsrechten ab. Im Umfang wird dokumentiert, welche Daten abgerufen und welche Aktionen gegebenenfalls erlaubt werden.'],
        ['Ersetzt RFI-IRFOS vorhandene EDR- oder XDR-Plattformen?', 'RFI kann neben vorhandenen Endpoint Detection and Response (EDR), Extended Detection and Response (XDR) und anderen Sicherheitsprodukten arbeiten. Integrationen übernehmen ausgewählte Sicherheitsbeobachtungen in das RFI SOC-Portal. Die unterstützten Funktionen hängen vom jeweiligen Connector ab. Die CrowdStrike-Falcon-Integration bietet derzeit beispielsweise Lesezugriff auf offene Alerts und aggregierte Endpunkt-Statusdaten; sie führt keine Host-Isolation oder andere Schreibaktionen aus.'],
        ['Was kostet das Managed SOC?', 'Das Managed SOC startet bei 24.450 € pro Jahr. Der Endpreis richtet sich nach den überwachten Systemen, Standorten und Cloud-Konten sowie den vereinbarten Servicezusagen. Umfang, Preis und SLA halten wir in einem schriftlichen Angebot fest.'],
      ],
      cta: 'Pläne und Umfang vergleichen',
    },
  },
  onboarding: {
    en: {
      title: 'Get Started with RFI-IRFOS · RFI-IRFOS',
      description: 'Connect an AI agent, run a free domain check, start a self-service security assessment or scope ongoing security services with RFI-IRFOS.',
      label: 'Onboarding',
      h1: 'Get started with RFI-IRFOS in minutes',
      lead: 'From your first MCP connection to continuous security operations. Connect an agent, run a free domain check or start a self-service scan. Researcher-reviewed assessments and Managed SOC deployments follow their own review and scope.',
      entryPath: [
        { title: 'Connect through MCP', tag: 'Fastest start', summary: 'Connect the hosted RFI endpoint to Claude, Cursor, Codex or another MCP client. Public security tools work without an account. OAuth connects a signed-in user to their customer workspace. Setup takes under one minute.', cta: 'Connect your agent', href: '/#agent-connect', icon: 2 },
        { title: 'Free instant domain check', tag: '€0 · No account', summary: 'Check any public website for certificate, security-header, DNS and email-protection issues. The check is read-only, needs no email and stores no result. Results are ready in up to 30 seconds.', cta: 'Check any website', href: '/?check=any#domain-check', icon: 1 },
        { title: 'Researcher-reviewed domain check', tag: '€0 · For your domain', summary: 'Submit a domain you own or are authorized to test. A researcher reviews the request and sends an evidence-backed report with attack scenarios and next steps, usually within one business day.', cta: 'Request a domain report', href: '/#domain-check', icon: 4 },
        { title: 'Start with Starter', tag: '€99 / month', summary: 'Buy online, set up two-factor sign-in, connect your application and start a focused vulnerability hunt. The first scan can be running in about five minutes after payment.', cta: 'Choose a plan', href: '/access/', icon: 3 },
        { title: 'Expand your coverage', tag: 'Plans and services', summary: 'Growth adds scheduled testing and code-level remediation, Pro adds compliance checks, and Business coordinates security across a portfolio. Request a plan upgrade and we apply it straight away. Listed providers connect from the catalogue with one click.', cta: 'Explore plans and services', href: '/access/', icon: 0 },
        { title: 'Full Managed SOC', tag: 'From €24,450/year', summary: 'We reply to a Managed SOC request within 24 hours. Once your systems and requirements are clear, the written offer follows within 72 hours. After offer approval and payment, initial setup takes under 10 minutes: receive your access code by email, set up 2FA, sign in and connect a listed provider from the catalogue with one click. We complete the baseline before steady-state monitoring begins.', cta: 'Explore Managed SOC', href: '/managed-soc/', icon: 5 },
      ],
      adoptionHeading: 'From first check to continuous security',
      adoptionCopy: [
        'Connect your existing environment to RFI-IRFOS and start with the security capabilities your organisation needs. There is no requirement to replace your existing security stack or deploy every component at once. Start with a security assessment, connect an existing security provider, or arrange a Managed SOC.',
        'We work with your infrastructure, configure the access and integrations required for the agreed scope, and establish the service boundaries. Add systems, data sources and capabilities as your requirements evolve. Your team retains control over its systems, access permissions and response authority, while RFI handles technical setup and operational delivery within the agreed scope.',
      ],
      gettingStartedHeading: 'Getting started takes three steps',
      gettingStartedSteps: [
        ['Choose your starting point', 'Choose the first thing you want to secure, assess or monitor. Start with an MCP connection, a free instant domain check, a researcher-reviewed domain report or a self-service plan.', 'Connect an agent, run an instant check, request a reviewed domain report or choose a paid plan. Each path starts with one clear action.'],
        ['Connect or submit', 'Connect an MCP client or application using the access permissions you approve. For a researcher-reviewed assessment, submit a domain your organisation owns or is authorised to test.', 'For a researcher-reviewed check, submit a domain you own or are authorized to test. For a self-service scan, connect the application and grant the access requested by your selected plan.'],
        ['Use your results and expand', 'Review the result in context, then decide what to do next. Add scheduled testing, code remediation, compliance support or Managed SOC as your needs grow.', 'Move from an initial finding to scheduled testing, compliance evidence, remediation or Managed SOC as your requirements grow. The next step is yours to choose.'],
      ],
      gettingStartedCopy: [
        'The quick routes take minutes: connect an MCP client in under one minute, get a free instant-check result within 30 seconds, or have your first Starter scan running about five minutes after payment. Once a product is connected, automated compliance scans start immediately when enabled, and the compliance baseline is ready within about one minute. To run a security scan, select the product from the security scan dropdown and start it. This first scan takes up to five minutes, depending on the codebase, and usually establishes the product’s overall baseline. A researcher-reviewed domain report usually arrives within one business day. For Managed SOC, expect a reply within 24 hours and a written offer within 72 hours after the systems are clear. After offer approval and payment, initial setup takes under 10 minutes. The Managed SOC baseline is completed before steady-state monitoring begins.',
      ],
      sectionHeading: 'What we set up with your team',
      cards: [
        ['Scope and priorities', 'We identify your critical applications, endpoints, cloud accounts, identities and business priorities, then document which systems are included.', 'The scope record names approved targets, excluded systems and the teams responsible for them. This gives engineers and analysts a shared boundary for deployment, monitoring and response, and provides a clear reference when your environment changes.'],
        ['Endpoint prevention', 'We plan deployment of RFI-IRFOS endpoint sensing and prevention for the agreed endpoints, including ownership, coverage and response policy.', 'The rollout defines which devices receive the endpoint component, the policy applied to each group and the prevention actions permitted. Existing endpoint protection can remain active. We document responsibilities and coordinate policies to reduce conflicting actions.'],
        ['Existing security sources', 'We connect the sources you authorize, which can include Wazuh, network sensors, identity providers, cloud services and case-management tools. Each connector has a defined data and action boundary.', 'For every source, we agree the credentials, permissions, fields collected and any available response actions. The integration list can include endpoint, identity, network, cloud and ticketing products. The selected connectors depend on your environment and agreed scope.'],
        ['Response and escalation', 'We agree severity levels, who can be contacted, which immediate containment actions are approved and when your team must make the decision.', 'The escalation plan records primary and backup contacts, notification paths and the decisions reserved for your staff. Controls can act immediately only within the actions you authorize. Other decisions are routed to your named contacts with the incident context.'],
        ['Evidence and reporting', 'We determine what incident records, remediation history, compliance evidence and customer-facing Trust Center information belong in the portal.', 'The reporting scope defines which records are retained, who can access them and how findings, actions and retests are linked. Approved evidence can support internal reviews, customer questionnaires and Trust Center updates, subject to your plan and configuration.'],
        ['CrowdStrike Falcon telemetry', 'A customer-side adapter retrieves open Falcon alerts and aggregated endpoint status using OAuth2 read-only access.', 'The adapter runs in your environment and forwards minimised security observations to the SOC Portal. Falcon credentials and raw endpoint data stay on your side. The connector does not isolate hosts, contain endpoints or perform write operations. Those actions require separately authorized controls.'],
      ],
      proseHeading: 'Managed SOC deployment and operational onboarding',
      prose: [
        'Before monitoring starts, we confirm authorized targets, endpoint and source coverage, integrations, escalation contacts, retention needs and any systems that must remain out of scope. The service is configured to the customer environment and the response actions agreed with your team.',
        'We connect the endpoint sensing and prevention layer first, followed by the selected telemetry sources. A baseline period helps us understand normal activity, tune detections and agree which events require immediate containment, an engineer investigation or customer approval. We document the live coverage and any source that is unavailable or still being configured.',
        'Once operational, the service continuously monitors the agreed environment. If active attack behavior is detected, the prevention layer can block or contain it immediately. An engineer takes over incident response within the agreed one-hour commitment, investigates what happened and coordinates next steps. When the incident exposes a code weakness, the Managed SOC includes a remediation change within 24 hours under the agreed scope and SLA.',
      ],
      stepsHeading: 'The Managed SOC deployment sequence',
      steps: [
        ['Define', 'Set objectives, systems, authorization, boundaries, response actions and escalation contacts.', 'We document what is in scope, what must remain untouched, who owns each system and who can approve response actions. This gives both teams a shared operating plan before any deployment or monitoring begins.'],
        ['Connect', 'Deploy the endpoint component and configure customer-approved integrations with least-privilege access.', 'Each integration is configured with the permissions needed for its agreed function. We verify the connection, confirm the expected data fields and record any source that is unavailable or still awaiting customer setup.'],
        ['Baseline', 'Confirm coverage, expected activity, alert routing and the conditions for automatic containment.', 'The initial operating period establishes what normal activity looks like and whether expected endpoints and data sources are reporting. The team tunes detections and checks that notifications reach the right contacts before steady-state monitoring.'],
        ['Operate', 'Monitor the agreed environment continuously and block or contain detected active attacks.', 'The service reviews endpoint and connected-source telemetry against the agreed coverage. Endpoint prevention can act immediately when an authorized control and policy identify active attack behavior.'],
        ['Respond', 'An engineer investigates incidents, coordinates next steps and contacts your team within the agreed response commitment.', 'The one-hour commitment covers human incident response: the engineer assesses the event, identifies affected systems and follows the escalation plan. It does not mean an incident is guaranteed to be fully resolved within one hour.'],
        ['Improve', 'Deliver remediation, retest changes, tune the environment and retain agreed evidence for future reviews.', 'After an incident or assessment, the team tracks agreed remediation and checks changes through retesting. Lessons from operations can inform detection tuning and evidence updates, while your team retains approval over code changes and reserved risk decisions.'],
      ],
      bridgeHeading: 'After the SOC is live',
      bridge: [
        'Once the agreed sources and endpoint controls are active, monitoring follows the coverage and response plan established with your team. When prevention rules identify active attack behavior, an authorized control can block or contain it while the investigation continues. An engineer takes over incident response within the agreed one-hour commitment and coordinates investigation, escalation and next steps.',
        'If work identifies a software weakness within scope, the Managed SOC delivers the agreed remediation change within 24 hours under the applicable service commitment and SLA. Your team reviews code changes and retains decisions assigned to it in the escalation plan. Reporting and evidence follow the retention and access settings confirmed during onboarding.',
      ],
      choiceHeading: 'What your team controls',
      choices: [
        ['System scope', 'You approve the assets, repositories, tenants and endpoints that are in scope.', 'The approved list identifies included systems, exclusions and any testing or monitoring limits. You can update it through the agreed change process so new applications, accounts or endpoints are not treated as covered before they have been reviewed.'],
        ['Response authority', 'You agree in advance which containment actions may run immediately and which require your approval.', 'The response matrix describes actions such as endpoint containment, notification and escalation, and names the controls that may execute them. Actions outside that authority are routed to your contacts for a decision rather than assumed to be approved.'],
        ['Engineering changes', 'Your team reviews and merges code changes. We do not silently write to your default branch.', 'We can prepare remediation as guidance, a patch or a pull/merge request according to the agreed repository access. Your engineers retain review, approval and merge authority, and the change is retested under the documented conditions.'],
        ['Data and access', 'Your team chooses integrations and permissions, and we document the data handled by each connected source.', 'Access follows the selected integration and least-privilege configuration. We record which credentials stay in your environment, what observations are forwarded and whether a connector is read-only or can trigger an approved action.'],
        ['Escalation contacts', 'You nominate the people and channels used for incident notifications and decisions.', 'The plan can include primary and backup contacts, after-hours routing, severity thresholds and decision owners. Your team can set which incidents require immediate notice and how an unanswered escalation is handled under the agreed service terms.'],
        ['Retention and reporting', 'You agree what operational records are retained and who can view reports and evidence.', 'Retention and access are set for the engagement and relevant platform configuration. This helps align incident history, remediation records and customer-facing evidence with your internal review process and data-handling requirements.'],
      ],
      faqHeading: 'Onboarding and operating questions',
      faq: [
        ['What happens after we request onboarding?', 'We reply within 24 hours. After your systems and requirements are clear, we send the written offer within 72 hours. Managed SOC starts at €24,450 per year. The final price depends on the systems, locations, cloud accounts and service commitments in scope. After offer approval and payment, initial setup takes under 10 minutes. Your access code arrives by email, then you set up 2FA, sign in and connect a listed provider from the catalogue with one click. The Managed SOC baseline is completed before steady-state monitoring begins.'],
        ['What do you need from our team?', 'A technical contact, an incident escalation contact, the list of systems in scope and approval for the selected integrations and endpoint deployment. Once the systems and requirements are clear, we send the scoped written offer within 72 hours. We agree response actions in advance so the service knows what it can do immediately and when to ask your team.'],
        ['How do endpoint sensing and prevention get deployed?', 'We agree endpoint coverage and policy with you. After offer approval and payment, initial setup takes under 10 minutes. Your access code arrives by email. Set up 2FA, sign in and connect a provider listed in the catalogue with one click. We complete the baseline before steady-state monitoring begins. Existing endpoint protection can remain in place. The design records which product owns each prevention or response action.'],
        ['How does the CrowdStrike Falcon integration work?', 'Choose CrowdStrike from the integration catalogue and select Connect. The connector uses OAuth2 read-only access to the Alerts and Hosts APIs to retrieve open alerts and aggregated endpoint status, then forwards minimised security observations to the RFI-IRFOS SOC Portal. Falcon credentials and raw endpoint data stay in your environment. The integration does not isolate hosts, contain endpoints or perform other write operations. Any prevention or containment comes from separately authorised controls.'],
        ['Do you need access to all our logs and systems?', 'No. We connect only the authorized sources and permissions needed for the scope. Some integrations send selected alert metadata, while others provide inventory or compliance observations. We document each source’s data fields and actions.'],
        ['Do you test production systems?', 'It depends on the engagement. We agree the targets, permitted methods and testing boundaries first. AI security testing can use a staging environment or designated test endpoints to protect production users and data.'],
        ['Where is our data processed?', 'Security operations are based in Graz, Austria. Customer data is processed within the agreed engagement and infrastructure boundaries. AI services that handle customer data use European endpoints. We document relevant data flows and access controls.'],
        ['How long do the first compliance and security scans take?', 'After you connect a product, automated compliance scans start immediately when enabled, and the compliance baseline is ready within about one minute. To run a security scan, select the product from the security scan dropdown and start it. The first scan takes up to five minutes, depending on the codebase, and usually establishes the product’s overall baseline. With Starter, your first scan can be running about five minutes after payment. A full report usually follows within 72 hours, depending on scope.'],
        ['What happens after a security assessment?', 'For a free researcher-reviewed domain check, expect the report within one business day. With Starter, your first scan can be running about five minutes after payment. A full report usually follows within 72 hours, depending on scope. Findings remain traceable in the customer portal with evidence, risk context and remediation guidance. Depending on the scope, we develop fixes, open a pull or merge request, retest the change and retain the resulting evidence for later reviews.'],
        ['How quickly do you respond to an attack?', 'Our endpoint sensing and prevention capability can block or contain active attack activity as it is detected. The one-hour commitment is for a human engineer to take over and coordinate incident response. It does not mean waiting for technical containment to begin. A remediation change is delivered within 24 hours under the agreed scope and SLA, while full resolution depends on the incident.'],
        ['Can you assess AI agents and MCP integrations?', 'Yes. We examine prompt injection, excessive permissions, unsafe tool execution, data access, MCP authentication, cross-tool trust boundaries and human approval mechanisms. Testing follows your actual application architecture rather than relying only on generic model benchmarks.'],
        ['What happens if an incident needs a decision from us?', 'The escalation plan names your contacts and the decisions reserved for your team. Our engineer shares the incident context and available options. Automatic containment proceeds only within the actions authorized during onboarding.'],
      ],
      cta: 'Discuss your onboarding scope',
    },
    de: {
      title: 'Onboarding für Sicherheitsleistungen · RFI-IRFOS',
      description: 'Verbinden Sie einen Agenten, prüfen Sie eine Domain kostenlos oder starten Sie mit einem Self-Service-Sicherheitstest bei RFI-IRFOS.',
      label: 'Onboarding',
      h1: 'Starten Sie in wenigen Minuten mit RFI-IRFOS',
      lead: 'Vom ersten MCP-Connect bis zum laufenden Sicherheitsbetrieb: Verbinden Sie einen Agenten, prüfen Sie eine Domain kostenlos oder starten Sie einen Self-Service-Scan. Recherchierte Domain-Berichte und Managed-SOC-Rollouts haben jeweils eigene Prüf- und Abstimmungszeiten.',
      entryPath: [
        { title: 'Über MCP verbinden', tag: 'Schnellster Einstieg', summary: 'Verbinden Sie den gehosteten RFI-Endpunkt mit Claude, Cursor, Codex oder einem anderen MCP-Client. Öffentliche Sicherheitstools funktionieren ohne Konto. OAuth verbindet angemeldete Nutzer mit ihrem Kundenbereich. Die Einrichtung dauert weniger als eine Minute.', cta: 'Agent verbinden', href: '/#agent-connect', icon: 2 },
        { title: 'Kostenloser Domain-Sofortcheck', tag: '€0 · Ohne Konto', summary: 'Prüfen Sie öffentliche Websites auf Zertifikate, Sicherheits-Header, DNS und E-Mail-Schutz. Der Check ist schreibgeschützt, benötigt keine E-Mail-Adresse und speichert kein Ergebnis. Das Ergebnis liegt innerhalb von 30 Sekunden vor.', cta: 'Website prüfen', href: '/?check=any#domain-check', icon: 1 },
        { title: 'Geprüfter Domain-Bericht', tag: '€0 · Für Ihre Domain', summary: 'Reichen Sie eine Domain ein, die Ihnen gehört oder die Sie prüfen lassen dürfen. Ein Researcher prüft die Anfrage und erstellt üblicherweise innerhalb eines Werktags einen evidenzbasierten Bericht mit Angriffsszenarien und nächsten Schritten.', cta: 'Domain-Bericht anfragen', href: '/#domain-check', icon: 4 },
        { title: 'Mit Starter beginnen', tag: '€99 / Monat', summary: 'Buchen Sie online, richten Sie die Zwei-Faktor-Anmeldung ein, verbinden Sie Ihre Anwendung und starten Sie eine gezielte Schwachstellensuche. Der erste Scan kann etwa fünf Minuten nach der Zahlung laufen.', cta: 'Tarif auswählen', href: '/access/', icon: 3 },
        { title: 'Abdeckung erweitern', tag: 'Tarife und Leistungen', summary: 'Growth ergänzt geplante Tests und Remediation im Code, Pro ergänzt Compliance-Prüfungen, Business koordiniert Sicherheit über mehrere Systeme. Beantragen Sie ein Tarif-Upgrade, setzen wir es umgehend um. Gelistete Anbieter verbinden Sie mit einem Klick aus dem Katalog.', cta: 'Tarife und Leistungen ansehen', href: '/access/', icon: 0 },
        { title: 'Full Managed SOC', tag: 'Ab 24.450 €/Jahr', summary: 'Wir antworten innerhalb von 24 Stunden auf eine Managed-SOC-Anfrage. Sobald Systeme und Anforderungen geklärt sind, folgt das schriftliche Angebot innerhalb von 72 Stunden. Nach Angebotsfreigabe und Zahlung dauert die Ersteinrichtung weniger als 10 Minuten: Zugangscode per E-Mail erhalten, 2FA einrichten, anmelden und einen gelisteten Anbieter mit einem Klick aus dem Katalog verbinden. Die Managed-SOC-Baseline ist abgeschlossen, bevor die Überwachung im Regelbetrieb beginnt.', cta: 'Managed SOC ansehen', href: '/managed-soc/', icon: 5 },
      ],
      adoptionHeading: 'Vom ersten Check zur laufenden Sicherheit',
      adoptionCopy: [
        'Verbinden Sie Ihre bestehende Umgebung mit RFI-IRFOS und starten Sie mit den Sicherheitsfunktionen, die Ihre Organisation braucht. Sie müssen weder Ihren bestehenden Sicherheits-Stack ersetzen noch alle Komponenten auf einmal einführen. Beginnen Sie mit einer Sicherheitsprüfung, verbinden Sie einen vorhandenen Sicherheitsanbieter oder stimmen Sie ein Managed SOC ab.',
        'Wir arbeiten mit Ihrer bestehenden Infrastruktur, richten die erforderlichen Zugriffe und Integrationen ein und dokumentieren den vereinbarten Leistungsumfang. Weitere Systeme, Datenquellen und Funktionen können ergänzt werden, wenn sich Ihre Anforderungen ändern. Ihr Team behält die Kontrolle über Systeme, Berechtigungen und Reaktionsbefugnisse, während RFI die technische Einrichtung und den Betrieb innerhalb des vereinbarten Umfangs übernimmt.',
      ],
      gettingStartedHeading: 'Der Einstieg erfolgt in drei Schritten',
      gettingStartedSteps: [
        ['Einstieg wählen', 'Wählen Sie, was Sie zuerst absichern, prüfen oder überwachen möchten. Starten Sie mit einer MCP-Verbindung, einem kostenlosen Domain-Sofortcheck, einem geprüften Domain-Bericht oder einem Self-Service-Tarif.', 'Verbinden Sie einen Agenten, starten Sie einen Sofortcheck, fragen Sie einen geprüften Domain-Bericht an oder wählen Sie einen kostenpflichtigen Tarif. Jeder Weg beginnt mit einer klaren Aktion.'],
        ['Verbinden oder einreichen', 'Verbinden Sie einen MCP-Client oder eine Anwendung mit den Berechtigungen, die Sie freigeben. Für eine Prüfung durch Forschende reichen Sie eine Domain ein, die Ihrer Organisation gehört oder die Sie prüfen lassen dürfen.', 'Für einen geprüften Bericht reichen Sie eine Domain ein, die Ihnen gehört oder zu deren Prüfung Sie berechtigt sind. Für einen Self-Service-Scan verbinden Sie Ihre Anwendung und erlauben den Zugriff, den der gewählte Tarif benötigt.'],
        ['Ergebnisse nutzen und erweitern', 'Ordnen Sie das Ergebnis ein und entscheiden Sie über den nächsten Schritt. Ergänzen Sie geplante Tests, Code-Remediation, Compliance-Unterstützung oder Managed SOC, wenn Ihr Bedarf wächst.', 'Erweitern Sie erste Erkenntnisse um geplante Tests, Compliance-Nachweise, Remediation oder Managed SOC. Sie entscheiden über den nächsten Schritt.'],
      ],
      gettingStartedCopy: [
        'Die schnellen Einstiege dauern nur Minuten: Ein MCP-Client ist in weniger als einer Minute verbunden, der kostenlose Sofortcheck liefert sein Ergebnis innerhalb von 30 Sekunden, und der erste Starter-Scan kann etwa fünf Minuten nach Zahlung laufen. Nach der Produktverbindung starten aktivierte automatisierte Compliance-Scans sofort, und die Compliance-Baseline ist innerhalb von etwa einer Minute erstellt. Den ersten Security-Scan starten Sie über die Produktauswahl. Dieser Scan dauert je nach Codebasis bis zu fünf Minuten und bildet üblicherweise die Gesamtbaseline des Produkts. Ein geprüfter Domain-Bericht folgt üblicherweise innerhalb eines Werktags. Beim Managed SOC antworten wir binnen 24 Stunden und senden das schriftliche Angebot innerhalb von 72 Stunden, sobald die Systeme geklärt sind. Nach Angebotsfreigabe und Zahlung dauert die Ersteinrichtung weniger als 10 Minuten. Die Managed-SOC-Baseline ist abgeschlossen, bevor die Überwachung im Regelbetrieb beginnt.',
      ],
      sectionHeading: 'Was wir gemeinsam mit Ihrem Team einrichten',
      cards: [
        ['Umfang und Prioritäten', 'Wir bestimmen kritische Anwendungen, Endpunkte, Cloud-Konten, Identitäten und Geschäftsziele und halten fest, welche Systeme einbezogen sind.', 'Die Umfangsdokumentation nennt freigegebene Ziele, ausgeschlossene Systeme und zuständige Teams. Damit haben Engineering und Analyse eine gemeinsame Grenze für Bereitstellung, Überwachung und Reaktion sowie eine klare Grundlage, wenn sich Ihre Umgebung ändert.'],
        ['Endpoint-Prävention', 'Wir planen die Bereitstellung der RFI-IRFOS Endpoint-Sensorik und Prävention für die vereinbarten Endpunkte, einschließlich Zuständigkeit, Abdeckung und Reaktionsrichtlinie.', 'Der Rollout legt fest, welche Geräte die Endpoint-Komponente erhalten, welche Richtlinie für Gruppen gilt und welche Präventionsmaßnahmen erlaubt sind. Vorhandener Endpoint-Schutz kann aktiv bleiben. Zuständigkeiten werden dokumentiert und Richtlinien abgestimmt, damit sich Aktionen nicht widersprechen.'],
        ['Vorhandene Sicherheitsquellen', 'Wir binden die von Ihnen freigegebenen Quellen an, etwa Wazuh, Netzwerksensoren, Identitätsanbieter, Cloud-Dienste und Fallmanagement. Jede Integration hat eine definierte Daten- und Aktionsgrenze.', 'Für jede Quelle vereinbaren wir Zugangsdaten, Berechtigungen, erfasste Felder und verfügbare Reaktionsmaßnahmen. Die Liste kann Endpoint-, Identitäts-, Netzwerk-, Cloud- und Ticketsysteme umfassen. Die Auswahl richtet sich nach Ihrer Umgebung und dem vereinbarten Umfang.'],
        ['Reaktion und Eskalation', 'Wir vereinbaren Schweregrade, Ansprechpersonen, freigegebene Sofortmaßnahmen und Fälle, in denen Ihr Team entscheiden muss.', 'Der Eskalationsplan benennt Haupt- und Ersatzkontakte, Benachrichtigungswege und Entscheidungen, die Ihrem Team vorbehalten sind. Kontrollen dürfen sofort nur innerhalb der freigegebenen Maßnahmen handeln. Andere Entscheidungen gehen mit dem Incident-Kontext an Ihre Ansprechpersonen.'],
        ['Nachweise und Berichte', 'Wir legen fest, welche Vorfälle, Remediation-Verläufe, Compliance-Nachweise und Trust-Center-Angaben im Portal liegen sollen.', 'Der Berichtsumfang legt fest, welche Datensätze aufbewahrt werden, wer sie sehen darf und wie Befunde, Maßnahmen und Retests verknüpft sind. Freigegebene Nachweise können interne Prüfungen, Kundenfragebögen und Trust-Center-Aktualisierungen unterstützen, je nach Tarif und Konfiguration.'],
        ['CrowdStrike-Falcon-Telemetrie', 'Ein Adapter ruft offene Falcon-Alerts und aggregierte Endpunkt-Statusdaten mit OAuth2-Lesezugriff ab.', 'Der Adapter läuft in Ihrer Umgebung und überträgt minimierte Sicherheitsbeobachtungen an das SOC-Portal. Falcon-Zugangsdaten und rohe Endpunktdaten bleiben auf Ihrer Seite. Der Connector isoliert keine Hosts, dämmt keine Endpunkte ein und führt keine Schreibaktionen aus. Dafür sind separat freigegebene Kontrollen nötig.'],
      ],
      proseHeading: 'Ein Rollout, der zu Ihrer Umgebung passt',
      prose: [
        'Vor Beginn der Überwachung bestätigen wir die freigegebenen Ziele, Endpunkt- und Quellenabdeckung, Integrationen, Eskalationskontakte, Aufbewahrungsbedarf und alle Systeme, die außerhalb des Umfangs bleiben. Der Dienst wird für die Kundenumgebung und die mit Ihrem Team vereinbarten Reaktionsmaßnahmen konfiguriert.',
        'Wir binden zuerst Endpoint-Sensorik und Prävention an und anschließend die ausgewählten Telemetriequellen. Eine Ausgangsphase hilft, normales Verhalten zu verstehen, Erkennungen abzustimmen und festzulegen, welche Ereignisse sofort eingedämmt werden, eine technische Untersuchung brauchen oder Ihre Freigabe erfordern. Wir dokumentieren die aktive Abdeckung und Quellen, die noch nicht verfügbar oder eingerichtet sind.',
        'Im Betrieb überwacht der Dienst die vereinbarte Umgebung laufend. Erkennt die Präventionsschicht aktives Angriffsverhalten, kann sie es sofort blockieren oder eindämmen. Ein Ingenieur übernimmt die Incident Response innerhalb der vereinbarten Stunde, untersucht den Vorfall und koordiniert die nächsten Schritte. Zeigt sich dabei eine Code-Schwachstelle, umfasst das Managed SOC gemäß vereinbartem Umfang und SLA eine Remediation-Änderung binnen 24 Stunden.',
      ],
      stepsHeading: 'Die Onboarding-Schritte',
      steps: [
        ['Festlegen', 'Ziele, Systeme, Freigaben, Grenzen, Reaktionsmaßnahmen und Eskalationskontakte bestimmen.', 'Wir dokumentieren den Umfang, unberührte Systeme, Zuständigkeiten und die Personen, die Reaktionsmaßnahmen freigeben. So haben beide Teams einen gemeinsamen Betriebsplan, bevor Bereitstellung oder Überwachung beginnt.'],
        ['Anbinden', 'Endpoint-Komponente bereitstellen und freigegebene Integrationen mit minimalen Berechtigungen konfigurieren.', 'Jede Integration erhält die Berechtigungen, die für ihre vereinbarte Funktion nötig sind. Wir prüfen die Verbindung, bestätigen erwartete Datenfelder und halten Quellen fest, die noch nicht verfügbar sind oder auf Ihre Einrichtung warten.'],
        ['Ausgangsbasis bilden', 'Abdeckung, erwartete Aktivität, Alarmwege und Bedingungen für automatische Eindämmung bestätigen.', 'In der ersten Betriebsphase prüfen wir, ob erwartete Endpunkte und Datenquellen melden, und erfassen normales Verhalten. Das Team stimmt Erkennungen ab und kontrolliert, ob Benachrichtigungen die richtigen Kontakte erreichen, bevor der Regelbetrieb beginnt.'],
        ['Betreiben', 'Die vereinbarte Umgebung laufend überwachen und erkannte aktive Angriffe blockieren oder eindämmen.', 'Der Dienst wertet Endpoint- und Telemetriedaten aus angebundenen Quellen innerhalb der vereinbarten Abdeckung aus. Endpoint-Prävention kann sofort handeln, wenn eine freigegebene Kontrolle und Richtlinie aktives Angriffsverhalten erkennen.'],
        ['Reagieren', 'Ein Ingenieur untersucht Vorfälle, koordiniert die nächsten Schritte und kontaktiert Ihr Team innerhalb der vereinbarten Reaktionszeit.', 'Die vereinbarte Stunde gilt für die menschliche Incident Response: Der Ingenieur bewertet den Vorfall, identifiziert betroffene Systeme und folgt dem Eskalationsplan. Sie bedeutet keine Garantie, dass jeder Vorfall innerhalb einer Stunde vollständig behoben ist.'],
        ['Verbessern', 'Remediation liefern, Änderungen retesten, Umgebung abstimmen und vereinbarte Nachweise aufbewahren.', 'Nach einem Vorfall oder einer Prüfung verfolgen wir vereinbarte Remediation und prüfen Änderungen durch Retests. Erkenntnisse aus dem Betrieb können Erkennungen und Nachweise verbessern, während Ihr Team Freigaben für Code-Änderungen und vorbehaltene Risikoentscheidungen behält.'],
      ],
      bridgeHeading: 'Was nach dem Onboarding passiert',
      bridge: [
        'Sobald die vereinbarten Quellen und Endpoint-Kontrollen aktiv sind, läuft die Überwachung gemäß der mit Ihrem Team festgelegten Abdeckung und Reaktionsplanung. Erkennt eine Präventionsrichtlinie aktives Angriffsverhalten, kann eine freigegebene Kontrolle es blockieren oder eindämmen, während die Untersuchung weiterläuft. Ein Ingenieur übernimmt die Incident Response innerhalb der vereinbarten Stunde und koordiniert Untersuchung, Eskalation und nächste Schritte.',
        'Zeigt sich dabei eine Softwareschwachstelle im vereinbarten Umfang, liefert das Managed SOC die vereinbarte Remediation-Änderung innerhalb von 24 Stunden gemäß Leistungszusage und SLA. Ihr Team prüft Code-Änderungen und behält die im Eskalationsplan zugewiesenen Entscheidungen. Berichte und Nachweise folgen den beim Onboarding bestätigten Aufbewahrungs- und Zugriffseinstellungen.',
      ],
      choiceHeading: 'Was Ihr Team kontrolliert',
      choices: [
        ['Systemumfang', 'Sie geben die Assets, Repositories, Mandanten und Endpunkte frei, die in den Auftrag fallen.', 'Die freigegebene Liste benennt enthaltene Systeme, Ausschlüsse und Test- oder Überwachungsgrenzen. Über den vereinbarten Änderungsprozess können Sie sie aktualisieren, damit neue Anwendungen, Konten oder Endpunkte nicht ohne vorherige Prüfung als abgedeckt gelten.'],
        ['Reaktionsbefugnis', 'Sie legen vorab fest, welche Eindämmungsmaßnahmen sofort laufen dürfen und welche Ihre Zustimmung brauchen.', 'Die Reaktionsmatrix beschreibt Maßnahmen wie Endpoint-Eindämmung und Eskalation und benennt die Kontrollen, die sie ausführen dürfen. Maßnahmen außerhalb dieser Befugnis werden Ihren Kontakten zur Entscheidung vorgelegt und nicht als genehmigt vorausgesetzt.'],
        ['Änderungen am Code', 'Ihr Team prüft und merged Code-Änderungen. Wir schreiben nicht still auf Ihren Standard-Branch.', 'Je nach vereinbartem Repository-Zugriff können wir Hinweise, einen Patch oder einen Pull/Merge Request bereitstellen. Ihre Entwickler behalten Prüfung, Freigabe und Merge. Die Änderung wird unter den dokumentierten Bedingungen retestet.'],
        ['Daten und Zugriff', 'Ihr Team wählt Integrationen und Berechtigungen aus und wir dokumentieren die Daten, die jede Quelle verarbeitet.', 'Der Zugriff richtet sich nach ausgewählter Integration und Least-Privilege-Konfiguration. Wir dokumentieren, welche Zugangsdaten in Ihrer Umgebung bleiben, welche Beobachtungen übertragen werden und ob ein Connector schreibgeschützt ist oder eine freigegebene Aktion auslösen kann.'],
        ['Eskalationskontakte', 'Sie bestimmen Personen und Kanäle für Incident-Benachrichtigungen und Entscheidungen.', 'Der Plan kann Haupt- und Ersatzkontakte, Erreichbarkeit außerhalb der Geschäftszeiten, Schweregrade und Entscheidungsverantwortliche enthalten. Sie legen fest, welche Vorfälle sofort gemeldet werden und wie eine unbeantwortete Eskalation gemäß den vereinbarten Bedingungen weiterläuft.'],
        ['Aufbewahrung und Berichte', 'Sie vereinbaren, welche Betriebsdaten aufbewahrt werden und wer Berichte und Nachweise sehen darf.', 'Aufbewahrung und Zugriff werden für den Auftrag und die relevante Plattformkonfiguration festgelegt. So lassen sich Incident-Verlauf, Remediation-Datensätze und kundenbezogene Nachweise mit internen Prüfprozessen und Anforderungen an den Umgang mit Daten abstimmen.'],
      ],
      faqHeading: 'Fragen zu Onboarding und Betrieb',
      faq: [
        ['Was passiert, nachdem wir Onboarding anfragen?', 'Wir antworten innerhalb von 24 Stunden. Sobald Systeme und Anforderungen geklärt sind, senden wir das schriftliche Angebot innerhalb von 72 Stunden. Das Managed SOC startet bei 24.450 € pro Jahr. Der Endpreis richtet sich nach den Systemen, Standorten, Cloud-Konten und Servicezusagen im Umfang. Nach Angebotsfreigabe und Zahlung dauert die Ersteinrichtung weniger als 10 Minuten. Sie erhalten den Zugangscode per E-Mail, richten 2FA ein, melden sich an und verbinden einen gelisteten Anbieter mit einem Klick aus dem Katalog. Die Managed-SOC-Baseline ist abgeschlossen, bevor die Überwachung im Regelbetrieb beginnt.'],
        ['Was braucht Ihr Team von uns?', 'Eine technische Ansprechperson, einen Incident-Kontakt, die Liste der Systeme im Umfang und die Freigabe für Integrationen und Endpoint-Bereitstellung. Sobald Systeme und Anforderungen geklärt sind, senden wir das schriftliche Angebot innerhalb von 72 Stunden. Reaktionsmaßnahmen vereinbaren wir vorab, damit klar ist, was sofort passieren darf und wann wir Ihr Team fragen.'],
        ['Wie werden Endpoint-Sensorik und Prävention bereitgestellt?', 'Wir stimmen Endpoint-Abdeckung und Richtlinie mit Ihnen ab. Nach Angebotsfreigabe und Zahlung dauert die Ersteinrichtung weniger als 10 Minuten. Sie erhalten den Zugangscode per E-Mail, richten 2FA ein, melden sich an und verbinden einen im Katalog gelisteten Anbieter mit einem Klick. Die Managed-SOC-Baseline ist abgeschlossen, bevor die Überwachung im Regelbetrieb beginnt. Vorhandener Endpoint-Schutz kann bestehen bleiben. Im Design steht, welches Produkt welche Präventions- oder Reaktionsaktion ausführt.'],
        ['Wie funktioniert die CrowdStrike-Falcon-Integration?', 'Wählen Sie CrowdStrike im Integrationskatalog aus und klicken Sie auf Verbinden. Der Connector nutzt OAuth2-Lesezugriff auf die Alerts- und Hosts-APIs, ruft offene Alerts und aggregierte Endpunkt-Statusdaten ab und überträgt minimierte Sicherheitsbeobachtungen an das RFI-IRFOS SOC-Portal. Falcon-Zugangsdaten und rohe Endpunktdaten bleiben in Ihrer Umgebung. Die Integration isoliert keine Hosts, dämmt keine Endpunkte ein und führt keine Schreibaktionen aus. Prävention oder Eindämmung erfolgt über separat freigegebene Kontrollen.'],
        ['Brauchen Sie Zugriff auf alle unsere Logs und Systeme?', 'Nein. Wir binden nur die freigegebenen Quellen und Berechtigungen an, die der vereinbarte Umfang braucht. Manche Integrationen senden ausgewählte Alarm-Metadaten, andere liefern Inventar- oder Compliance-Beobachtungen. Die Datenfelder und Aktionen jeder Quelle werden dokumentiert.'],
        ['Testen Sie Produktionssysteme?', 'Das hängt vom Auftrag ab. Ziele, erlaubte Methoden und Testgrenzen vereinbaren wir vorher. AI-Security-Tests können in einer Staging-Umgebung oder an festgelegten Testendpunkten laufen, damit Produktionsnutzer und -daten geschützt bleiben.'],
        ['Wo werden unsere Daten verarbeitet?', 'Der Sicherheitsbetrieb sitzt in Graz, Österreich. Kundendaten werden innerhalb der vereinbarten Auftrags- und Infrastrukturgrenzen verarbeitet. KI-Dienste, die Kundendaten verarbeiten, nutzen europäische Endpunkte. Relevante Datenflüsse und Zugriffskontrollen dokumentieren wir.'],
        ['Wie lange dauern die ersten Compliance- und Security-Scans?', 'Nach der Produktverbindung starten aktivierte automatisierte Compliance-Scans sofort, und die Compliance-Baseline ist innerhalb von etwa einer Minute erstellt. Einen Security-Scan starten Sie über die Produktauswahl. Dieser erste Scan dauert je nach Codebasis bis zu fünf Minuten und bildet üblicherweise die Gesamtbaseline des Produkts. Mit Starter kann der erste Scan etwa fünf Minuten nach der Zahlung laufen. Ein vollständiger Bericht folgt je nach Umfang üblicherweise innerhalb von 72 Stunden.'],
        ['Was passiert nach einer Sicherheitsprüfung?', 'Bei einem kostenlosen, durch Forschende geprüften Domain-Check folgt der Bericht innerhalb eines Werktags. Mit Starter kann der erste Scan etwa fünf Minuten nach der Zahlung laufen. Ein vollständiger Bericht folgt je nach Umfang üblicherweise innerhalb von 72 Stunden. Befunde bleiben im Kundenportal mit Belegen, Risikokontext und Remediation-Hinweisen nachvollziehbar. Je nach Umfang entwickeln wir Fixes, öffnen einen Pull oder Merge Request, retesten die Änderung und bewahren die Nachweise für spätere Prüfungen auf.'],
        ['Wie schnell reagieren Sie auf einen Angriff?', 'Unsere Endpoint-Sensorik und Prävention können aktives Angriffsverhalten blockieren oder eindämmen, sobald es erkannt wird. Die Zusage von einer Stunde gilt für die Übernahme und Koordination durch einen menschlichen Ingenieur. Sie bedeutet nicht, dass die technische Eindämmung bis dahin wartet. Eine Remediation-Änderung liefern wir innerhalb von 24 Stunden gemäß vereinbartem Umfang und SLA. Die vollständige Lösung hängt vom Vorfall ab.'],
        ['Prüfen Sie KI-Agenten und MCP-Integrationen?', 'Ja. Wir prüfen Prompt Injection, übermäßige Berechtigungen, unsichere Tool-Ausführung, Datenzugriff, MCP-Authentifizierung, Vertrauensgrenzen zwischen Tools und menschliche Freigaben. Der Test folgt Ihrer tatsächlichen Anwendungsarchitektur und stützt sich nicht nur auf allgemeine Modell-Benchmarks.'],
        ['Was passiert, wenn ein Vorfall eine Entscheidung von uns braucht?', 'Der Eskalationsplan benennt Ihre Kontakte und Entscheidungen, die Ihr Team selbst trifft. Unser Ingenieur teilt Kontext und Optionen. Automatische Eindämmung läuft nur innerhalb der Maßnahmen, die Sie beim Onboarding freigegeben haben.'],
      ],
      cta: 'Onboarding-Umfang besprechen',
    },
  },
}

const ICONS = [IconShieldCheck, IconDeviceDesktopAnalytics, IconRadar, IconCode, IconChecklist, IconLock, IconUsers, IconBuilding, IconBook]
const LINK_STYLE = { color: 'var(--accent-text)', textDecoration: 'none', fontWeight: 700 } as const
const GUIDE_CARD_HUES = ['#36cdb2', '#4f8cf0', '#8f76f2', '#ee6a98', '#f0ad3c', '#f27a54'].map(ib => ({
  '--ib': ib,
  '--ib2': ib2(ib),
  '--hue-bg': `color-mix(in srgb, ${ib} 11%, transparent)`,
  '--hue-border': `color-mix(in srgb, ${ib} 40%, transparent)`,
}) as CSSProperties)

function localGuideHref(locale: LandingLocale, href: string) {
  if (!href.startsWith('/')) return href
  const suffixAt = href.search(/[?#]/)
  const path = suffixAt < 0 ? href : href.slice(0, suffixAt)
  const suffix = suffixAt < 0 ? '' : href.slice(suffixAt)
  return `${localePath(locale, path)}${suffix}`
}

export function BuyerGuideBody({ slug, locale, onAsk }: { slug: BuyerSlug; locale: LandingLocale; onAsk?: (label: string) => void }) {
  const d = GUIDE[slug][locale]
  const de = locale === 'de'
  useEffect(() => {
    document.title = d.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', d.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', d.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', d.description)
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', d.title)
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', d.description)
    upsertJsonLd('ld-breadcrumb', breadcrumbJsonLd(d.label, localePath(locale, `/${slug}`)))
    upsertJsonLd('ld-faqpage', faqPageJsonLd(d.faq.map(([q, a]) => [q, faqPlain(a)] as const)))
  }, [d, locale, slug])

  const compareSections: GuideSection[] = [
    { heading: d.sectionHeading, paragraphs: [], cards: d.cards },
    { heading: d.proseHeading, paragraphs: d.prose, cta: 'access' },
    { heading: d.stepsHeading, paragraphs: [], cards: d.steps },
    ...(d.bridgeHeading ? [{ heading: d.bridgeHeading, paragraphs: d.bridge ?? [], cta: 'demo' as const }] : []),
    { heading: d.choiceHeading, paragraphs: [], cards: d.choices },
  ]
  const onboardingSections: GuideSection[] = [
    { heading: '', paragraphs: [], entryPath: d.entryPath ?? [] },
    { heading: d.adoptionHeading ?? '', paragraphs: d.adoptionCopy ?? [] },
    { heading: d.gettingStartedHeading ?? '', paragraphs: [], cards: d.gettingStartedSteps ?? [], afterCards: d.gettingStartedCopy ?? [] },
    { heading: d.sectionHeading, paragraphs: [], cards: d.cards },
    { heading: d.proseHeading, paragraphs: d.prose, cta: 'access' },
    { heading: d.stepsHeading, paragraphs: [], cards: d.steps },
    ...(d.bridgeHeading ? [{ heading: d.bridgeHeading, paragraphs: d.bridge ?? [], cta: 'demo' as const }] : []),
    { heading: d.choiceHeading, paragraphs: [], cards: d.choices },
  ]
  const sections = slug === 'onboarding' ? onboardingSections : compareSections
  return <div className={`data-solutions rfi-landing buyer-guide-${slug}`}><div className="data-wrap">
    <header className="data-hero">
      <div className="svc-title-row"><Reveal><h1>{d.h1}</h1></Reveal></div>
      <Reveal delay={1}><p className="data-lede">{d.lead}</p></Reveal>
      <Reveal delay={2}><div className="svc-hero-actions">
        {slug === 'onboarding' ? <>
          <a href={localePath(locale, '/squad/') + '#agent-connect'} className="svc-secondary"><IconDeviceDesktopAnalytics size={18} stroke={2} aria-hidden />{de ? 'Agent verbinden' : 'Connect your agent'}</a>
          <a href={localGuideHref(locale, '/?check=any#domain-check')} className="data-cta"><IconRadar size={18} stroke={2} aria-hidden />{de ? 'Kostenlosen Sofort-Check starten' : 'Try the free instant check'} <IconArrowRight size={17} aria-hidden /></a>
        </> : <>
        <a href={localePath(locale, '/access/')} className="svc-secondary"><IconBook size={18} stroke={2} aria-hidden />{de ? 'Leistungen und Preise' : 'Services and pricing'}</a>
        {onAsk
          ? <button type="button" className="data-cta" onClick={() => onAsk(d.label)}>{slug === 'compare' ? <IconChecklist size={18} stroke={2} aria-hidden /> : <IconMessageQuestion size={18} stroke={2} aria-hidden />}{d.cta} <IconArrowRight size={17} aria-hidden /></button>
          : <a className="data-cta" href={localePath(locale, '/#contact')}>{slug === 'compare' ? <IconChecklist size={18} stroke={2} aria-hidden /> : <IconMessageQuestion size={18} stroke={2} aria-hidden />}{d.cta} <IconArrowRight size={17} aria-hidden /></a>}
        </>}
      </div></Reveal>
    </header>

    {sections.map((section, index) => <section key={section.heading} className="data-section">
      {(section.heading || section.paragraphs.length > 0) && <Reveal><div className="data-section-head">{section.heading && <h2>{section.heading}</h2>}
        {section.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
      </div></Reveal>}
      {section.entryPath && <ServiceCapabilityCards
        cards={section.entryPath.map(card => [card.title, card.tag ?? ''])}
        details={section.entryPath.map(card => [card.summary, ''] as [string, string])}
        icons={section.entryPath.map(card => ICONS[card.icon % ICONS.length])}
        hue={i => GUIDE_CARD_HUES[i % GUIDE_CARD_HUES.length]}
        labels={section.entryPath.map(card => card.tag)}
        actions={section.entryPath.map(card => ({ label: card.cta, href: localGuideHref(locale, card.href) }))}
        closeLabel={de ? 'Schließen' : 'Close'}
      />}
      {section.cards && <ServiceCapabilityCards
        cards={section.cards.map(([title, body]) => [title, body])}
        details={section.cards.map(([, summary, detail]) => [summary, detail ?? ''])}
        icons={section.cards.map((_, i) => ICONS[(index * 2 + i) % ICONS.length])}
        hue={i => GUIDE_CARD_HUES[i % GUIDE_CARD_HUES.length]}
        closeLabel={de ? 'Schließen' : 'Close'}
      />}
      {section.afterCards && <Reveal><div className="data-section-head buyer-guide-after-cards">
        {section.afterCardsHeading && <h2>{section.afterCardsHeading}</h2>}
        {section.afterCards.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
      </div></Reveal>}
      {section.cta && <Reveal><div className="svc-cta-row">
        {section.cta === 'access'
          ? <a href={localePath(locale, '/access/')} className="data-cta"><IconBook size={18} stroke={2} aria-hidden />{de ? 'Umfang und Preis auf Zugang ansehen' : 'See scope and price on Access'} <span aria-hidden="true">→</span></a>
          : <a href={DEMO_START_URL} onClick={addDemoFrom} className="data-cta"><IconFlask size={18} stroke={2} aria-hidden />{de ? 'Einen ersten Blick werfen' : 'Get a first look'} <span aria-hidden="true">→</span></a>}
      </div></Reveal>}
    </section>)}

    <section className="data-section buyer-guide-faq-section">
      <Reveal><div className="data-section-head"><h2>{d.faqHeading}</h2></div></Reveal>
      <div className="svc-faq">
        {d.faq.map(([q, a], i) => <Reveal key={q} delay={(i % 2) + 1}><FaqItem q={q} a={a} id={`buyer-faq-${slug}-${i}`} /></Reveal>)}
      </div>
    </section>

    <section className="data-section buyer-guide-cta-section">
      <Reveal><div className="svc-ask rfi-glass-flat rfi-glass-solid">
        <div className="data-icon rfi-ri-box"><IconMessageQuestion size={26} stroke={1.6} /></div>
        <div className="svc-ask-copy">
          <h3>{de ? 'Noch Fragen?' : 'Still have questions?'}</h3>
          <p>{de ? 'Schreiben Sie uns kurz, worum es geht. ' : 'Tell us briefly what it is about. '}
            <a href={localePath(locale, '/faq/')} style={LINK_STYLE}>{de ? 'Weitere Antworten stehen in den FAQ' : 'More answers are in the FAQ'}</a>.</p>
        </div>
        {onAsk
          ? <button type="button" className="data-cta svc-ask-btn" onClick={() => onAsk(d.label)}>{de ? 'Frage stellen' : 'Ask a question'}</button>
          : <a className="data-cta svc-ask-btn" href={localePath(locale, '/#contact')}>{de ? 'Frage stellen' : 'Ask a question'}</a>}
      </div></Reveal>
    </section>
  </div></div>
}
