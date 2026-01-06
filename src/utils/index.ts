export const pvacodes_base_url = 'https://beta.pvacodes.com/app/api.php';
export const smsactivate_url = `https://api.sms-activate.ae/stubs/handler_api.php?api_key=${process.env.SMSACTIVATE_API_KEY}`;
export const pvacodes_url = (params: string): string => `${pvacodes_base_url}${params}&key=${process.env.PVACODES_API_KEY}`;
export const vks = ['vk.com', 'VK reg7', 'Vk.com8', 'VK5', 'VKcom7', 'VKConnect3', 'vkontakte2']
export function replaceFirstAndLast(
  str: string,
  first: string,
  last: string
): string {
  if (str.length < 2) return str;

  return first + str.slice(1, -1) + last;
}
