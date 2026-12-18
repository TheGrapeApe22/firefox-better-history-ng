import React from 'react';
import { History } from './history-item';
import getMessage from './i18n';

const WeekView = ({ visits, date, viewDay }) => {
  if (!visits || !date) return <div>{getMessage('somethingWentWrong')}</div>;
  const start = date.clone().startOf('week');
  return <div className="history-week-container">
    {Array.from({ length: 7 }, (_, i) => <div className="calendar-weekday" key={`weekday-${i}`}>{start.clone().add(i, 'days').format('dddd')}</div>)}
    {Array.from({ length: 7 }, (_, i) => {
      const day = start.clone().add(i, 'days');
      return <div className="history-week-day" key={day.format('YYYY-MM-DD')}>
        <button className="calendar-day-number" onClick={() => viewDay(day)}>{day.format('D')}</button>
        <div className="history-week-day-items">{visits[i]?.length ? <History visits={visits[i]} /> : null}</div>
      </div>;
    })}
  </div>;
};

export default WeekView;
