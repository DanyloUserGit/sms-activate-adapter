# SMS-Activate Adapter

An API adapter that exposes the **SMS-Activate** protocol (`handler_api.php`) on top of a different virtual-number provider, **PVACodes**. Software built for SMS-Activate can switch providers by changing only the base URL, with no code changes.

## Features

- Implements the SMS-Activate actions: `getBalance`, `getCountries`, `getServicesList`, `getNumber`, `getStatus`, `setStatus`
- Translates requests and responses between the two APIs: country IDs, service codes, statuses, and plain-text responses (`ACCESS_BALANCE:…`, `ACCESS_NUMBER:…`, `STATUS_OK:…`)
- Static country and number mappings (`countries.json`, `numbers.json`)
- PowerShell start script with auto-restart for Windows servers (`start.ps1`)

## Tech stack

NestJS · TypeScript · Fetch API

## Usage

Point your client to the adapter instead of SMS-Activate:

```
GET http://localhost:8000/stubs/handler_api.php?action=getBalance&api_key=...
GET http://localhost:8000/stubs/handler_api.php?action=getNumber&service=fb&country=USA
GET http://localhost:8000/stubs/handler_api.php?action=getStatus&id=<activationId>
```

## Getting started

```bash
npm install
# create a .env file with the variables below
npm run start:dev
```

| Variable | Description |
|---|---|
| `PVACODES_API_KEY` | PVACodes API key |
| `SMSACTIVATE_API_KEY` | SMS-Activate API key |
| `PORT` | HTTP port (default `8000`) |
