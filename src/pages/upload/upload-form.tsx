import { Card } from "primereact/card";
import { useEffect, useState } from "react";
import { useLoaderData, useMatch, useNavigate, useSearchParams } from "react-router";
import BreadCrumbItem from "../../components/breadcrumb/breadcrumb-item.component";
import BreadCrumbs from "../../components/breadcrumb/breadcrumb.component";
import AnalyzeTransactions from "../../components/upload/analyze-transactions";
import BankSetup from "../../components/upload/bank-setup";
import ImportSources from "../../components/upload/import-sources";
import UploadTransactionsComponent from "../../components/upload/upload-transactions";
import { i10n } from "../../config/prime-locale";
import { useNotification } from "../../context/notification-context";
import { ImportJob } from "../../types/types";

const ImportJobFormView = () => {
  const importJob = useLoaderData() as ImportJob | undefined
  const reviewAll = useMatch('/upload/review')
  const reviewing = reviewAll || importJob?.status === 'REVIEW'
  const navigate = useNavigate()
  const { success } = useNotification()
  const [params] = useSearchParams()
  const source = params.get('source')
  const [choosing, setChoosing] = useState(false)
  const title = reviewing ? 'page.import.review.title'
    : !importJob && source === 'bank' ? choosing ? 'page.bank.choose' : 'page.bank.title'
      : !importJob && source === 'csv' ? 'page.bank.csv' : 'page.nav.settings.import'

  useEffect(() => {
    if (importJob?.finished || importJob?.status === 'COMPLETED') {
      success('page.user.profile.import.success')
      navigate(`/upload/${ importJob.slug }/result`, { replace: true })
    }
  }, [importJob])

  if (importJob?.finished || importJob?.status === 'COMPLETED') return null

  const header = () => <div className='px-2 py-2 border-b text-center font-bold'>{ i10n(title) }</div>

  return <>
    <BreadCrumbs>
      <BreadCrumbItem label='page.nav.transactions'/>
      <BreadCrumbItem label='page.title.import.overview' href='/upload'/>
      <BreadCrumbItem label={ title }/>
    </BreadCrumbs>

    <Card header={ header } className='my-4 mx-2'>
      { importJob || reviewAll
        ? <AnalyzeTransactions key={ importJob?.slug } importJob={ importJob }/>
        : source === 'csv' ? <UploadTransactionsComponent/>
          : source === 'bank' ? <BankSetup onChoosing={ setChoosing }/>
            : <ImportSources/> }
    </Card>
  </>
}

export default ImportJobFormView
