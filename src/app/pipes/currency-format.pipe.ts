import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'currencyformat'
})
export class CurrencyFormatPipe implements PipeTransform {
  transform(value: number, symbol: string = 'Rs'): string {
    if (value == null) return 'Rs 0';
    return `${symbol} ${value.toLocaleString()} /day`;
  }
}
