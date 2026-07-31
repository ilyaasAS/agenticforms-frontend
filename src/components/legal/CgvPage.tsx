import { Link } from 'react-router-dom'
import { LegalLayout } from './LegalLayout'

// Page dédiée aux Conditions Générales de Vente (CGV)
export function CgvPage() {
  return (
    <LegalLayout title="Conditions Générales de Vente">
      {/* Préambule sur l'application des CGV */}
      <p>
        Les présentes Conditions Générales de Vente (CGV) régissent l&apos;utilisation des
        services proposés par AgenticForms, accessible via le site agenticforms.com.
      </p>

      {/* Clause 1 : Définition de l'objet du contrat */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">1. Objet</h2>
        <p>
          Les CGV définissent les conditions dans lesquelles AgenticForms fournit ses services de
          création et de gestion de formulaires intelligents aux utilisateurs professionnels et
          particuliers.
        </p>
      </section>

      {/* Clause 2 : Description des services */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">2. Services proposés</h2>
        <p>
          AgenticForms propose une plateforme permettant de créer, personnaliser et déployer des
          formulaires assistés par intelligence artificielle. Les fonctionnalités disponibles
          dépendent de l&apos;offre souscrite par l&apos;utilisateur.
        </p>
      </section>

      {/* Clause 3 : Conditions tarifaires et modalités de paiement */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">3. Tarifs et paiement</h2>
        <p>
          Les tarifs en vigueur sont indiqués sur le site au moment de la souscription. Le
          paiement s&apos;effectue par les moyens proposés sur la plateforme. Toute facturation
          est due selon la périodicité choisie (mensuelle ou annuelle).
        </p>
      </section>

      {/* Clause 4 : Information sur le droit de rétractation */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">4. Droit de rétractation</h2>
        <p>
          Conformément à la réglementation applicable, l&apos;utilisateur dispose d&apos;un délai
          de 14 jours pour exercer son droit de rétractation, sauf exception prévue par la loi pour
          les contenus numériques.
        </p>
      </section>

      {/* Clause 5 : Support et contact */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">5. Contact</h2>
        <p>
          Pour toute question relative aux CGV, vous pouvez nous contacter via la page{' '}
          <Link to="/contact" className="text-[#2563eb] underline-offset-2 hover:underline">
            Contact
          </Link>
          .
        </p>
      </section>
    </LegalLayout>
  )
}