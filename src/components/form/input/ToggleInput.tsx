import React from "react";
import { useInputField } from "./InputGroup";

type ToggleInputProps = {
    id: string,
    onChange?: (_: string) => void,
    value?: boolean,
    label?: string,
    className?: string
}

export const ToggleInput = (props: ToggleInputProps) => {
    const [field, _, onChange] = useInputField({ onChange: props.onChange, field: props })

    const onToggle = () => {
        const value = field.value === undefined ? true : !field.value
        onChange({
            persist: () => {},
            currentTarget: {
                value: value
            }
        })
    }

    if (!field) return <></>
    return (
        <button type='button' role='switch' id={ props.id } aria-checked={ !!field.value }
                aria-label={ props.label }
                className={ `w-8 h-5 ${props.className} cursor-pointer
                         rounded-full ${field.value ? 'bg-lime-500' : 'bg-gray-500'}
                         relative` }
                onClick={ onToggle }>
            <span className={`absolute h-4 w-4 bg-white rounded-full top-0.5 left-0.5
                               transition-all duration-300
                               ${field.value ? 'translate-x-3' : ''}`} />
        </button>
    )
}
