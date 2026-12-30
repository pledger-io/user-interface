import { Card } from "primereact/card";
import { Message } from "primereact/message";
import { useState } from "react";
import { useParams } from "react-router";
import BreadCrumbItem from "../../components/breadcrumb/breadcrumb-item.component";
import BreadCrumbs from "../../components/breadcrumb/breadcrumb.component";
import { Button } from "../../components/layout/button";
import Loading from "../../components/layout/loading.component";
import BankManagement from "../../components/upload/bank-management";
import { useBankSources } from "../../components/upload/use-bank-sources";
import { i10n } from "../../config/prime-locale";
import { useImportReview } from "../../context/import-review-context";

const BankConnectionView = () => {
  const { linkId } = useParams()
  const [revision, setRevision] = useState(0)
  const { sources, accounts, failed, loading } = useBankSources(revision)
  const source = sources.find(item => item.link.id === Number(linkId))
  const { refresh: refreshReview } = useImportReview()
  const refresh = () => {
    setRevision(value => value + 1)
    refreshReview()
  }

  return <>
    <BreadCrumbs>
      <BreadCrumbItem label='page.nav.transactions'/>
      <BreadCrumbItem label='page.title.import.overview' href='/upload'/>
      <BreadCrumbItem label='page.bank.management'/>
    </BreadCrumbs>
    <Card header={ <div className='px-2 py-2 border-b text-center font-bold'>{ i10n('page.bank.management') }</div> }
          className='my-4 mx-2'>
      { loading ? <Loading/> : <>
        { (failed || !source) && <div className='flex items-center gap-2 mb-4'>
          <Message severity='error' text={ i10n('page.bank.loadError') }/>
          <Button label='common.action.retry' icon='mdi:refresh' onClick={ refresh }/>
        </div> }
        { source && <BankManagement source={ source } accounts={ accounts } onRefresh={ refresh }/> }
      </> }
    </Card>
  </>
}

export default BankConnectionView
