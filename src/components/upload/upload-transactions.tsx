import { Icon } from "@iconify-icon/react";
import { useNotification } from "../../context/notification-context";
import { Button } from "../layout/button";
import { Upload } from "../../core/attachment";
import { Entity, Form, Input, SubmitButton } from "../form";
import { useState } from "react";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";

const UploadTransactionsComponent = () => {
  const [uploadToken, setUploadToken] = useState<string>('')
  const navigate = useNavigate()
  const { warning } = useNotification()

  const onSubmit = (entity: any) => {
    ImportJobRepository.create(entity)
      .then(response => navigate(`/upload/${ response.slug }/analyze`))
      .catch(() => warning('page.user.profile.import.error'))
  }

  return <>
    <Form entity='BatchImport' onSubmit={ onSubmit }>
      <Input.Hidden id='fileToken' required value={ uploadToken }/>

      <Entity.ImportConfig id='configuration' title='Import.config' required/>

      { !uploadToken && <div className={ `max-w-[25em] mx-auto mt-5` }>
        <Upload
          required
          label="ImportConfig.content"
          onUpload={ ({ fileCode }) => setUploadToken(fileCode) }
          accepts="text/csv"/>
      </div> }

      { uploadToken &&
        <div className='mt-2 flex justify-center'>
          <span>
            <Icon icon={ 'mdi:check-decagram' } className='text-green-500 mr-2'/>
          </span>
          { i10n('common.upload.file.success') }
        </div>
      }

      <div className='flex justify-between border-t pt-4 mt-4'>
        <Button type='button' text label='common.action.cancel' onClick={ () => navigate('/upload') }/>
        <SubmitButton icon={ 'mdi:skip-next' }
                      label='common.action.next'/>
      </div>
    </Form>
  </>
}

export default UploadTransactionsComponent
