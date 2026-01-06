import { Injectable } from '@nestjs/common';
import { pvacodes_url, replaceFirstAndLast, smsactivate_url, vks } from './utils';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AppService {
  async getBalance(): Promise<string> {
    const url = pvacodes_url('?do=check_balance');
    const response = await fetch(url);
    const json = await response.json()
    console.log(json)
    return `ACCESS_BALANCE:${json.data.credits}`;
  }
  async getCountries(): Promise<string> {
    const url = pvacodes_url('?do=get_countries');
    const response = await fetch(url);
    const json = await response.json();
    const countries = json.data.map((country) => {
      return {
        id: country.id,
        eng: country.full_name,
        multiService: 0,
        rent: 0,
        retry: 0,
        visible: 0,
      }
    });
    console.log("Countries:", countries);
    const text = JSON.stringify(countries);
    return text;
  }
  async getServicesList(countryId: string): Promise<string> {
    const countryParam = parseInt(countryId);

    const urlCountries = pvacodes_url('?do=get_countries');
    const responseCountries = await fetch(urlCountries);
    const jsonCountries = await responseCountries.json();
    const country = jsonCountries.data.find((c) => c.id === countryParam);

    const url = pvacodes_url(`?do=get_apps&country=${country?.eng || 'USA'}`);
    const response = await fetch(url);
    const json = await response.json();
    const apps = json.data.map((app) => {
      return {
        code: (app.full_name as string).toLowerCase().slice(0, 2),
        name: app.full_name,
      }
    });
    const text = JSON.stringify({
      status: "success",
      services: apps,
    });
    return text;
  }

  async getNumber(
    {
      service,
      country,
      phoneException,
    }: {
      service: string;
      country: string;
      phoneException?: string;
    }
  ): Promise<string> {

    console.log('countryId:', country);

    const countriesPath = path.join(process.cwd(), 'countries.json');
    const numbersPath = path.join(process.cwd(), 'numbers.json');

    let countriesMap: Record<string, string>;

    try {
      const file = fs.readFileSync(countriesPath, 'utf-8');
      countriesMap = JSON.parse(file);
    } catch (e) {
      console.error('Cannot read countrie.json', e);
      return 'COUNTRIES_FILE_ERROR';
    }

    const countryEng = countriesMap[country];

    if (!countryEng) {
      return 'BAD_COUNTRY';
    }

    console.log('countryEng:', countryEng);

    const isVkService = service.toLowerCase().includes('vk');
    const appsToTry = isVkService ? vks : [service];

    for (const appName of appsToTry) {

      const url = pvacodes_url(
        `?do=get_number` +
        `&country=${countryEng}` +
        `&app=${encodeURIComponent(appName)}` +
        (phoneException ? `&number=${phoneException}` : '')
      );

      const response = await fetch(url);
      const responseText = await response.text();

      const lines = responseText
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);

      const lastLine = lines[lines.length - 1];

      let json;
      try {
        json = JSON.parse(lastLine);
      } catch {
        console.warn('Skip invalid JSON for app:', appName);
        continue;
      }

      if (json.status?.code === '1000') {
        try {
          let numbers: any[] = [];

          if (fs.existsSync(numbersPath)) {
            const numbersFile = fs.readFileSync(numbersPath, 'utf-8');
            numbers = numbersFile ? JSON.parse(numbersFile) : [];
          }
          numbers = numbers.filter(n => n.number.replaceAll("+", "") == json.data.replaceAll("+", ""));
          numbers.push({
            country: countryEng,
            app: encodeURIComponent(appName),
            number: json.data,
            createdAt: new Date().toISOString(),
          });

          fs.writeFileSync(numbersPath, JSON.stringify(numbers, null, 2));
        } catch (e) {
          console.error('Failed to save number to numbers.json', e);
        }
        return "ACCESS_NUMBER:" + json.data + ":" + json.data;
      }
    }

    return 'NO_NUMBERS';
  }
  async getSMS(number: string) {
    if (!number) {
      return 'NO_NUMBER';
    }

    const dataPath = path.join(process.cwd(), 'numbers.json');

    let records: Array<{
      country: string;
      app: string;
      number: string;
      createdAt: string;
    }>;

    try {
      const file = fs.readFileSync(dataPath, 'utf-8');
      records = JSON.parse(file);
    } catch (e) {
      console.error('Cannot read numbers.json', e);
      return 'NUMBERS_FILE_ERROR';
    }

    const record = records.find(
      r => String(r.number) === String(number)
    );

    if (!record) {
      return 'NUMBER_NOT_FOUND';
    }

    const { country, app } = record;

    const urlSms = pvacodes_url(
      `?do=get_sms&country=${country}&app=${app}&number=${number}`
    );

    const responseSms = await fetch(urlSms);
    const jsonSms = await responseSms.json();
    console.log(urlSms, JSON.stringify(jsonSms));
    if (jsonSms.status?.code === '1000') {

      return "STATUS_OK:" + jsonSms.data;
    }
    return 'NO_SMS';
  }

  async setStatus(number: string): Promise<string> {
    const dataPath = path.join(process.cwd(), 'numbers.json');

    let records: Array<{
      country: string;
      app: string;
      number: string;
      createdAt: string;
    }>;

    try {
      const file = fs.readFileSync(dataPath, 'utf-8');
      records = JSON.parse(file);
    } catch (e) {
      console.error('Cannot read numbers.json', e);
      return 'NUMBERS_FILE_ERROR';
    }

    const record = records.find(
      r => String(r.number) === String(number)
    );

    if (!record) {
      return 'NUMBER_NOT_FOUND';
    }

    const { country, app } = record;

    const historyUrl = pvacodes_url(`?do=get_history&country=${country}&app=${app}`);
    const responseHistory = await fetch(historyUrl);
    const jsonHistory = await responseHistory.json();
    const number_id = jsonHistory.data.find((item) => item.number === number)?.id;

    const url = pvacodes_url(`?do=cancel_number&number_id=${number_id}`);
    const response = await fetch(url);
    const json = await response.json();
    console.log(json);
    return "STATUS_CHANGED";
  }



}
