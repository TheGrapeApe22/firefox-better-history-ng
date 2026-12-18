import Moment from 'moment';

function capitalize(word: string) {
  return word.charAt(0).toLocaleUpperCase() + word.slice(1);
}

async function search(start: Date, end: Date) {
  return await browser.history.search({
    text: '',
    startTime: start,
    endTime: end,
    maxResults: Number.MAX_SAFE_INTEGER,
  });
}
function getMap(start: Date, count: number) {
  const daysMap = new Map<string, browser.history.HistoryItem[]>();
  for (let i = 0; i < count; i++) {
    let day = Moment(start).clone().add(i, 'days');
    daysMap.set(day.format('YYYYMMDD'), []);
  }
  return daysMap;
}
function convertMap(map: Map<string, browser.history.HistoryItem[]>) {
  return [...map.values()].map((day) => day.sort((a, b) => (b.lastVisitTime || 0) - (a.lastVisitTime || 0)));
}

async function addEntries(
  daysMap: Map<string, browser.history.HistoryItem[]>,
  historyItems: browser.history.HistoryItem[],
  repeatedVisits: boolean
) {
  // Keep requests concurrent without flooding the history API on large profiles.
  for (let offset = 0; offset < historyItems.length; offset += 16) {
    await Promise.all(historyItems.slice(offset, offset + 16).map(async (historyItem) => {
      if (!historyItem.url) return;
      const visits = await browser.history.getVisits({ url: historyItem.url });
      if (repeatedVisits) addRepeatedVisits(daysMap, historyItem, visits);
      else addLatestVisits(daysMap, historyItem, visits);
    }));
  }
}

function addLatestVisits(
  daysMap: Map<string, browser.history.HistoryItem[]>,
  historyItem: browser.history.HistoryItem,
  visits: browser.history.VisitItem[]
) {
  const latestByDay = new Map<string, browser.history.VisitItem>();
  for (const visit of visits) {
    if (visit.visitTime === undefined) continue;
    const key = Moment(visit.visitTime).format('YYYYMMDD');
    if (daysMap.has(key) && (visit.visitTime || 0) > (latestByDay.get(key)?.visitTime || 0)) {
      latestByDay.set(key, visit);
    }
  }
  for (const [key, visit] of latestByDay) {
    daysMap.get(key)!.push({ ...historyItem, lastVisitTime: visit.visitTime, id: visit.id });
  }
}

function addRepeatedVisits(
  daysMap: Map<string, browser.history.HistoryItem[]>,
  historyItem: browser.history.HistoryItem,
  visits: browser.history.VisitItem[]
) {
  for (const visit of visits) {
    const dayKey = Moment(visit.visitTime).format('YYYYMMDD');
    if (visit.visitTime !== undefined && daysMap.has(dayKey)) {
      // create new HistoryItem's with different lastVisitTime
      const newHistoryItem = {
        ...historyItem,
        lastVisitTime: visit.visitTime,
        id: visit.id,
      };
      daysMap.get(dayKey)!.push(newHistoryItem);
    }
  }
}

async function getItems(start: Date, end: Date, daysToMap: number, repeatedVisits: boolean) {
  let historyItems = await search(start, end);
  const daysMap = getMap(start, daysToMap);
  await addEntries(daysMap, historyItems, repeatedVisits);
  return convertMap(daysMap);
}
export default class HistoryApi {
  static async getAllVisits(repeatedVisits: boolean) {
    const items = await search(new Date(0), new Date());
    if (!repeatedVisits) {
      return [[...items].filter(item => item.url).sort((a, b) => (b.lastVisitTime || 0) - (a.lastVisitTime || 0))];
    }
    const visits: browser.history.HistoryItem[] = [];
    for (let offset = 0; offset < items.length; offset += 16) {
      const chunks = await Promise.all(items.slice(offset, offset + 16).map(async item => {
        if (!item.url) return [];
        return (await browser.history.getVisits({ url: item.url })).map(visit => ({
          ...item, lastVisitTime: visit.visitTime, id: visit.id,
        }));
      }));
      chunks.forEach(chunk => visits.push(...chunk));
    }
    visits.sort((a, b) => (b.lastVisitTime || 0) - (a.lastVisitTime || 0));
    return [visits];
  }

  static async getDayVisits(today: Date, repeatedVisits: boolean) {
    const dateStart = Moment(today).startOf('day').toDate();
    const dateEnd = Moment(today).endOf('day').toDate();
    return await getItems(dateStart, dateEnd, 1, repeatedVisits);
  }

  static async getWeekVisits(today: Moment.Moment, repeatedVisits: boolean) {
    const dateStart = today.clone().startOf('week').toDate();
    const dateEnd = today.clone().endOf('week').toDate();
    return await getItems(dateStart, dateEnd, 7, repeatedVisits);
  }

  static async getMonthVisits(today: Moment.Moment, repeatedVisits: boolean) {
    const dateStart = today.clone().startOf('month').startOf('week');
    const days = Math.ceil((today.clone().endOf('month').diff(dateStart, 'days') + 1) / 7) * 7;
    const dateEnd = dateStart.clone().add(days - 1, 'days').endOf('day').toDate();
    return await getItems(dateStart.toDate(), dateEnd, days, repeatedVisits);
  }

  static formatDayHeader(date: Moment.Moment) {
    const day_number = date.format('Do');
    const month = date.format('MMMM');
    const year = date.format('YYYY');

    return `${day_number} ${capitalize(month)} ${year}`;
  }

  static formatWeekHeader(date: Moment.Moment) {
    return `${date.clone().startOf('week').format('ll')} – ${date.clone().endOf('week').format('ll')}`;
  }

  static formatMonthHeader(date: Moment.Moment) {
    const month = date.format('MMMM');
    const year = date.format('YYYY');

    return `${capitalize(month)} ${year}`;
  }

  static formatHistoryItem(date: Moment.Moment) {
    const day = date.format('dddd');
    const day_number = date.format('Do');
    const month = date.format('MMMM');

    return `${capitalize(day)} ${day_number} ${capitalize(month)}`;
  }
}
