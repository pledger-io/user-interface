import { Icon } from "@iconify-icon/react";
import { Message } from "primereact/message";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import { Button } from "../layout/button";

const ImportSources = () => {
  const navigate = useNavigate()
  const sources = [
    { type: 'csv', icon: 'mdi:file-upload-outline', title: 'page.bank.csv', badge: 'page.bank.once',
      description: 'page.bank.statement', action: 'page.bank.chooseFile' },
    { type: 'bank', icon: 'mdi:bank-outline', title: 'page.bank.title', badge: 'page.bank.daily',
      description: 'page.bank.automatic', action: 'page.bank.pricingReview' }
  ]

  return <div className='max-w-3xl mx-auto flex flex-col gap-4'>
    <h2 className='text-lg font-medium'>{ i10n('page.bank.question') }</h2>
    <div className='grid sm:grid-cols-2 gap-4'>
      { sources.map(source => <section key={ source.type }
          className='flex flex-col items-start gap-3 p-5 rounded-md border'>
        <Icon icon={ source.icon } width='2rem' className='text-primary'/>
        <h3 className='text-lg font-medium'>{ i10n(source.title) }</h3>
        <span className={ `px-2 py-1 text-xs rounded ${ source.type === 'bank'
          ? 'bg-amber-100 text-amber-900' : 'bg-blue-50 text-blue-900' }` }>{ i10n(source.badge) }</span>
        <p className='grow text-muted my-1'>{ i10n(source.description) }</p>
        <Button label={ source.action } onClick={ () => navigate(`?source=${ source.type }`) }/>
      </section>) }
    </div>
    <Message severity='info' text={ i10n('page.bank.shared') }/>
    <Button label='common.action.cancel' text className='self-start' onClick={ () => navigate('/upload') }/>
  </div>
}

export default ImportSources
