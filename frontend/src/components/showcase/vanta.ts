// Showcase copy for the Vanta page (Simeon 01.12.2026: the page ran on the plain text layout and did
// not look like the other service pages). Facts restate the Vanta connector as built in the portal
// and as described in landingPages.ts: client credentials + document ID, pull request or merge
// request as the fix, retest proof file in JSON uploaded and submitted to the chosen Vanta document,
// Drata connector, signed webhook and read-only evidence token for other systems.
import type { LandingSlug } from '../landingSlugs'
import type { ShowcaseDoc } from '../serviceShowcase'

const CONTROL_DE = [
  'Verarbeitung in Graz auf unserem eigenen Server',
  'KI-Aufrufe mit Kundenkontakt laufen über europäische Endpunkte',
  'Rollen für Admin, Engineer, Analyst und Auditor, Anmeldung mit 2FA',
  'Ihr Team gibt jede Behebung frei, der Retest startet nach dem Merge',
]
const CONTROL_EN = [
  'Processing in Graz on our own server',
  'AI calls that touch customer data run through European endpoints',
  'Roles for admin, engineer, analyst and auditor, sign-in with 2FA',
  'Your team approves every fix, and the retest starts after the merge',
]

export const PART: Partial<Record<LandingSlug, { en: ShowcaseDoc; de: ShowcaseDoc }>> = {
  'vanta-remediation': {
    en: {
      h1: 'RFI-IRFOS + Vanta: vulnerabilities fixed in code, proof in Vanta',
      lede: 'Vanta stays your system of record for SOC 2 and ISO 27001 and keeps watching your controls. We find the vulnerabilities in your applications, write the fix into your code from the Growth plan and retest it, and the retest proof arrives in the Vanta document you choose.',
      capabilitiesH2: 'Services at a glance',
      capabilities: [
        ['Testing below the control layer', 'Agents test your web apps, mobile apps, APIs and cloud environments, where a control monitor has no view.'],
        ['Findings with a proof of concept', 'Every finding is verified with a working proof of concept and rated, so your team sees what an attacker could do.'],
        ['The fix as a pull request', 'The fix arrives as a pull request or merge request in the affected repository, and your team reviews and merges it.'],
        ['Retest after the merge', 'Once the change is merged, the retest runs and confirms that the vulnerability is closed.'],
        ['Proof file in your Vanta document', 'The portal uploads the retest proof as a JSON file to the Vanta document you chose and submits it.'],
        ['Other platforms included', 'Drata has its own connector, and any other system takes a signed webhook or pulls with a read-only evidence token.'],
      ],
      capabilitiesCta: 'See access and plans',
      prose: {
        h2: 'Two layers, one audit',
        p: [
          'Vanta works at the control layer: it monitors your controls, holds your policies and gives your auditor one place to work. We work in the application layer underneath, where vulnerabilities live in code, configuration and cloud resources, and every finding leaves that layer as a merged fix with a passed retest.',
          'Your auditor keeps reading Vanta, and the technical proof that a vulnerability was found, fixed and retested sits beside the rest of the evidence. Vanta keeps the most recent submitted upload as the current evidence of a document, so the document always shows the latest state.',
        ],
      },
      pipelineH2: 'From connector to evidence in five steps',
      pipeline: [
        ['Connect', 'In the portal you add the Vanta connector with the client credentials of a Vanta application and the document ID.'],
        ['Find', 'Agents test your applications, APIs and cloud and back each finding with a proof of concept.'],
        ['Fix', 'The fix lands as a pull request or merge request, ready for your review.'],
        ['Retest', 'After the merge the retest runs against the same finding.'],
        ['Hand over', 'The proof file is uploaded to your Vanta document and submitted.'],
      ],
      boardH2: 'Every finding has its place in the portal',
      boardIntro: 'The board shows which findings are open, which fix is waiting for your merge and which retest proof has already reached Vanta.',
      boardTag: 'Example view',
      board: [
        { column: 'Open', cards: [['critical', 'SQL injection in the order search', 'api · orders'], ['medium', 'Session token without expiry', 'web · auth']] },
        { column: 'Triaged', cards: [['high', 'Storage bucket readable without sign-in', 'cloud · storage']] },
        { column: 'In progress', cards: [['high', 'Pull request open: access check on invoices', 'api · billing']] },
        { column: 'Fixed', cards: [['high', 'Hardcoded API key removed, proof sent to Vanta', 'mobile · build'], ['low', 'Verbose error page', 'web']] },
      ],
      controlH2: 'Data location and control',
      control: CONTROL_EN,
      audienceH2: 'Who does it fit?',
      audience: [
        ['Teams on Vanta', 'You run SOC 2 or ISO 27001 in Vanta and ship web, mobile or API software.'],
        ['Companies facing an audit', 'Your auditor wants proof that vulnerabilities were fixed and retested.'],
        ['Engineering teams', 'You want each fix delivered as a pull request you can review and merge.'],
      ],
    },
    de: {
      h1: 'RFI-IRFOS + Vanta: Schwachstellen im Code behoben, Beleg in Vanta',
      lede: 'Vanta bleibt Ihr System of Record für SOC 2 und ISO 27001 und überwacht weiterhin Ihre Kontrollen. Wir finden die Schwachstellen in Ihren Anwendungen, schreiben ab Growth die Behebung in Ihren Code und testen sie erneut, und der Retest-Beleg landet in dem Vanta-Dokument, das Sie auswählen.',
      capabilitiesH2: 'Leistungen im Überblick',
      capabilities: [
        ['Tests unterhalb der Kontrollen', 'Agenten testen Ihre Web-Apps, mobilen Apps, APIs und Cloud-Umgebungen, also dort, wohin eine Kontrollüberwachung keinen Einblick hat.'],
        ['Funde mit Proof of Concept', 'Jeder Fund wird mit einem funktionierenden Proof of Concept belegt und bewertet, sodass Ihr Team sieht, was ein Angreifer tun könnte.'],
        ['Die Behebung als Pull Request', 'Die Behebung kommt als Pull Request oder Merge Request im betroffenen Repository an, und Ihr Team prüft und übernimmt sie.'],
        ['Retest nach dem Merge', 'Sobald die Änderung übernommen ist, läuft der Retest und bestätigt, dass die Schwachstelle geschlossen ist.'],
        ['Nachweisdatei in Ihrem Vanta-Dokument', 'Das Portal lädt den Retest-Beleg als JSON-Datei in das gewählte Vanta-Dokument hoch und reicht ihn ein.'],
        ['Weitere Plattformen inklusive', 'Drata hat einen eigenen Connector, und jedes andere System erhält einen signierten Webhook oder liest mit einem Evidence-Token.'],
      ],
      capabilitiesCta: 'Zugang und Pläne ansehen',
      prose: {
        h2: 'Zwei Ebenen, ein Audit',
        p: [
          'Vanta arbeitet auf der Ebene der Kontrollen: Es überwacht Ihre Kontrollen, verwaltet Ihre Richtlinien und gibt Ihrer Prüfstelle einen zentralen Arbeitsplatz. Wir arbeiten eine Ebene darunter, in der Anwendung selbst, wo Schwachstellen in Code, Konfiguration und Cloud-Ressourcen liegen, und jeder Fund verlässt diese Ebene als übernommene Behebung mit bestandenem Retest.',
          'Ihre Prüfstelle liest weiterhin in Vanta, und der technische Nachweis, dass eine Schwachstelle gefunden, behoben und erneut getestet wurde, liegt dort neben den übrigen Belegen. Vanta führt den zuletzt eingereichten Upload als aktuellen Nachweis eines Dokuments, daher zeigt das Dokument stets den neuesten Stand.',
        ],
      },
      pipelineH2: 'Vom Connector zum Nachweis in fünf Schritten',
      pipeline: [
        ['Verbinden', 'Im Portal richten Sie den Vanta-Connector mit den Client-Zugangsdaten einer Vanta-Anwendung und der Dokument-ID ein.'],
        ['Finden', 'Agenten testen Ihre Anwendungen, APIs und Cloud und belegen jeden Fund mit einem Proof of Concept.'],
        ['Beheben', 'Die Behebung landet als Pull Request oder Merge Request, bereit für Ihre Prüfung.'],
        ['Retest', 'Nach dem Merge läuft der Retest gegen denselben Fund.'],
        ['Übergeben', 'Die Nachweisdatei wird in Ihr Vanta-Dokument hochgeladen und eingereicht.'],
      ],
      boardH2: 'Jeder Fund hat seinen Platz im Portal',
      boardIntro: 'Das Board zeigt, welche Funde offen sind, welche Behebung auf Ihren Merge wartet und welcher Retest-Beleg schon bei Vanta liegt.',
      boardTag: 'Beispielansicht',
      board: [
        { column: 'Offen', cards: [['critical', 'SQL-Injection in der Bestellsuche', 'api · orders'], ['medium', 'Sitzungs-Token ohne Ablauf', 'web · auth']] },
        { column: 'Eingeordnet', cards: [['high', 'Speicher-Bucket ohne Anmeldung lesbar', 'cloud · storage']] },
        { column: 'In Arbeit', cards: [['high', 'Pull Request offen: Zugriffsprüfung bei Rechnungen', 'api · billing']] },
        { column: 'Behoben', cards: [['high', 'Fest eingebauter API-Schlüssel entfernt, Beleg an Vanta', 'mobile · build'], ['low', 'Ausführliche Fehlerseite', 'web']] },
      ],
      controlH2: 'Datenort und Kontrolle',
      control: CONTROL_DE,
      audienceH2: 'Für wen passt es?',
      audience: [
        ['Teams auf Vanta', 'Sie führen SOC 2 oder ISO 27001 in Vanta und liefern Web-, Mobile- oder API-Software aus.'],
        ['Unternehmen vor dem Audit', 'Ihre Prüfstelle verlangt den Nachweis, dass Schwachstellen behoben und erneut getestet wurden.'],
        ['Engineering-Teams', 'Sie möchten jede Behebung als Pull Request erhalten, den Sie prüfen und übernehmen.'],
      ],
    },
  },
}
