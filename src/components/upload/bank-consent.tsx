import { Message } from "primereact/message";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import { Button } from "../layout/button";

const BankConsent = ({ onContinue }: { onContinue: () => void }) => {
  const navigate = useNavigate()
  return <div className='flex flex-col gap-4'>
    <div>
      <h2 className='text-lg font-medium mb-1'>{ i10n('page.bank.before') }</h2>
      <p className='text-muted'>{ i10n('page.bank.authorize') }</p>
    </div>
    <section className='border rounded-md p-4'>
      <div className='flex items-center justify-between gap-2'>
        <h3 className='text-lg font-medium'>open-banking.io</h3>
        <span className='rounded px-2 py-1 text-xs bg-amber-100 text-amber-900'>{ i10n('page.bank.paid') }</span>
      </div>
      <p className='text-muted my-2'>{ i10n('page.bank.billing') }</p>
      <a className='inline-flex items-center gap-2 text-primary' href='https://open-banking.io/en'
         target='_blank' rel='noreferrer'><i className='pi pi-external-link'/>{ i10n('page.bank.pricing') }</a>
    </section>
    <div>
      <h3 className='text-lg font-medium mb-1'>{ i10n('page.bank.scope') }</h3>
      <p className='text-muted'>{ i10n('page.bank.access') }</p>
    </div>
    <Message severity='info' text={ i10n('page.bank.readOnly') }/>
    <p className='text-muted'>{ i10n('page.bank.separate') }</p>
    <div className='flex flex-wrap gap-2 items-center justify-between border-t pt-4'>
      <Button label='common.action.cancel' text onClick={ () => navigate('/upload') }/>
      <div className='flex flex-wrap gap-2'>
        <Button label='page.bank.ready' outlined onClick={ onContinue }/>
        <a className='p-button gap-2' href='https://open-banking.io/en' target='_blank'
           rel='noreferrer' onClick={ onContinue }>
          { i10n('page.bank.continue') } <i className='pi pi-external-link'/>
        </a>
      </div>
    </div>
  </div>
}

export default BankConsent
