import { Link } from 'react-router-dom'
import { LegalLayout } from './LegalLayout'

// Page dédiée à la Politique de Confidentialité (RGPD)
export function PrivacyPage() {
  return (
    <LegalLayout title="Politique de confidentialité">
      {/* Introduction : contexte RGPD */}
      <p>
        La présente politique décrit la manière dont AgenticForms collecte, utilise et protège
        vos données personnelles conformément au Règlement Général sur la Protection des Données
        (RGPD).
      </p>

      {/* Clause 1 : Types de données traitées */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">1. Données collectées</h2>
        <p>
          Nous pouvons collecter les données suivantes : nom, adresse email, informations de
          compte, données de navigation et contenus créés via la plateforme.
        </p>
      </section>

      {/* Clause 2 : Raisons d'utilisation des données */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">2. Finalités du traitement</h2>
        <p>
          Vos données sont utilisées pour fournir et améliorer nos services, assurer la sécurité
          de la plateforme, répondre à vos demandes et respecter nos obligations légales.
        </p>
      </section>

      {/* Clause 3 : Cadre juridique du traitement */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">3. Base légale</h2>
        <p>
          Le traitement repose sur l&apos;exécution du contrat, votre consentement lorsque
          requis, et nos intérêts légitimes pour la sécurité et l&apos;amélioration du service.
        </p>
      </section>

      {/* Clause 4 : Politique de rétention des données */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">4. Durée de conservation</h2>
        <p>
          Les données sont conservées pendant la durée nécessaire aux finalités pour lesquelles
          elles ont été collectées, puis archivées ou supprimées conformément aux obligations
          légales.
        </p>
      </section>

      {/* Clause 5 : Droits des utilisateurs */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">5. Vos droits</h2>
        <p>
          Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de
          limitation, d&apos;opposition et de portabilité. Pour exercer ces droits, contactez-nous
          via la page{' '}
          <Link to="/contact" className="text-[#2563eb] underline-offset-2 hover:underline">
            Contact
          </Link>
          .
        </p>
      </section>

      {/* Clause 6 : Gestion des traceurs */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">6. Cookies</h2>
        <p>
          Le site peut utiliser des cookies techniques et analytiques. Vous pouvez configurer votre
          navigateur pour refuser certains cookies, sous réserve d&apos;une dégradation
          éventuelle de l&apos;expérience utilisateur.
        </p>
      </section>
    </LegalLayout>
  )
}