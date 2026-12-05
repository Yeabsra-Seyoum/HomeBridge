import type { ContractDetail } from '../types/contract';
import { contractReference } from '../utils/contract-view';

const titles = {
  PURCHASE: 'Real estate purchase agreement',
  RESERVATION: 'Real estate reservation agreement',
} as const;

// The contract itself. The page stays white with dark text in both themes,
// because it is a document and should read and print like paper.
export default function ContractDocument({
  contract,
}: {
  contract: ContractDetail;
}) {
  const paragraphs = contract.terms.split(/\n\s*\n/);

  return (
    <section
      aria-labelledby="contract-document-title"
      className="card overflow-hidden border border-base-content/10 bg-base-100"
    >
      <div className="flex items-center justify-between border-b border-base-content/10 px-5 py-3">
        <h2 id="contract-document-title" className="font-semibold">
          Contract document
        </h2>
        <span className="text-xs text-base-content/60">
          {paragraphs.length} sections
        </span>
      </div>

      <div className="bg-base-200 p-4 sm:p-6">
        <article className="mx-auto max-w-2xl rounded-md bg-white px-6 py-8 font-serif text-[15px] leading-relaxed text-gray-900 shadow-sm sm:px-10 sm:py-10">
          <h3 className="text-center text-sm font-bold tracking-[0.12em] uppercase">
            {titles[contract.type]}
          </h3>
          <p className="mt-1 text-center text-xs text-gray-500">
            Contract No. {contractReference(contract.id)}
          </p>

          <ol className="mt-8 grid gap-4">
            {paragraphs.map((paragraph, index) => {
              const [heading, ...rest] = paragraph.split('. ');
              return (
                <li key={index}>
                  <strong>
                    {index + 1}. {heading}.
                  </strong>{' '}
                  {rest.join('. ')}
                </li>
              );
            })}
          </ol>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {contract.signatures.map((signature) => (
              <div key={signature.role}>
                <p className="min-h-8 border-b border-gray-400 pb-1 text-xl italic">
                  {signature.signedAt ? signature.signerName : ''}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {signature.role === 'AGENT' ? 'Agent' : 'Buyer'}:{' '}
                  {signature.signerName}
                </p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
