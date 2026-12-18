import React from 'react';
import { History } from './history-item';
import getMessage from './i18n';

const MonthView = ({ visits, date, viewDay }) => {
  if (!visits || !date) return <div>{getMessage('somethingWentWrong')}</div>;
  const start = date.clone().startOf('month').startOf('week');
  const days = Math.ceil((date.clone().endOf('month').diff(start, 'days') + 1) / 7) * 7;
  return <div className="history-month-container">
    {Array.from({ length: 7 }, (_, i) => <div className="calendar-weekday" key={`weekday-${i}`}>{start.clone().add(i, 'days').format('dddd')}</div>)}
    {Array.from({ length: days }, (_, i) => {
      const day = start.clone().add(i, 'days');
      return <div className={`history-month-day${day.isSame(date, 'month') ? '' : ' disabled'}`} key={day.format('YYYY-MM-DD')}>
        <button className="calendar-day-number" onClick={() => viewDay(day)}>{day.format('D')}</button>
        <div className="history-month-day-items">{visits[i]?.length ? <History visits={visits[i]} /> : null}</div>
      </div>;
    })}
  </div>;
};

export default MonthView;
