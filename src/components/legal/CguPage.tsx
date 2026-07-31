import { LegalLayout } from './LegalLayout'

// Page dédiée aux Conditions Générales d'Utilisation (CGU)
export function CguPage() {
  return (
    <LegalLayout title="Conditions Générales d'Utilisation">
      {/* Introduction au contrat */}
      <p>
        L&apos;accès et l&apos;utilisation de la plateforme AgenticForms impliquent
        l&apos;acceptation pleine et entière des présentes Conditions Générales d&apos;Utilisation
        (CGU).
      </p>

      {/* Clause 1 : Accès au compte utilisateur */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">1. Accès au service</h2>
        <p>
          L&apos;utilisateur doit disposer d&apos;un compte valide pour accéder aux
          fonctionnalités de la plateforme. Il s&apos;engage à fournir des informations exactes
          lors de son inscription.
        </p>
      </section>

      {/* Clause 2 : Cadre légal d'utilisation */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">2. Utilisation autorisée</h2>
        <p>
          L&apos;utilisateur s&apos;engage à utiliser AgenticForms de manière conforme aux lois en
          vigueur et à ne pas détourner le service à des fins illicites, frauduleuses ou
          préjudiciables à des tiers.
        </p>
      </section>

      {/* Clause 3 : Droits sur les contenus */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">3. Propriété intellectuelle</h2>
        <p>
          L&apos;ensemble des éléments composant la plateforme (logiciels, marques, contenus) reste
          la propriété exclusive d&apos;AgenticForms. L&apos;utilisateur conserve la propriété des
          données et contenus qu&apos;il crée via le service.
        </p>
      </section>

      {/* Clause 4 : Limitations de responsabilité */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">4. Responsabilité</h2>
        <p>
          AgenticForms met en œuvre les moyens raisonnables pour assurer la disponibilité du
          service. Sa responsabilité ne saurait être engagée en cas d&apos;interruption temporaire
          liée à la maintenance ou à des événements indépendants de sa volonté.
        </p>
      </section>

      {/* Clause 5 : Évolutions des conditions */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">5. Modification des CGU</h2>
        <p>
          AgenticForms se réserve le droit de modifier les présentes CGU. Les utilisateurs seront
          informés de toute modification substantielle par email ou via la plateforme.
        </p>
      </section>
    </LegalLayout>
  )
}