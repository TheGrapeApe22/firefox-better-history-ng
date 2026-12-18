import React from 'react';
import Moment from 'moment';
import HistoryApi from 'history-api';

import DayView from 'day-view';
import WeekView from 'week-view';
import MonthView from 'month-view';
import Icon from 'icon';
import getMessage from './i18n';

// Keep the old numeric values so previously saved view preferences still work.
const VIEWS = { ALL: 3, DAY: 0, WEEK: 1, MONTH: 2 };
const VIEW_UNITS = { [VIEWS.DAY]: 'days', [VIEWS.WEEK]: 'weeks', [VIEWS.MONTH]: 'months' };

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      currentView: props.defaultView == null ? VIEWS.ALL : props.defaultView,
      date: Moment(),
      loading: true,
      search: '',
      searchInput: '',
      visits: [],
      repeatedVisits: props.repeatedVisits || false,
      error: false,
    };
    this.searchRef = React.createRef();
    this.requestId = 0;
  }

  componentDidMount() {
    window.addEventListener('keydown', this.onKeyDown, true);
    this.loadVisits();
  }

  componentWillUnmount() {
    window.removeEventListener('keydown', this.onKeyDown, true);
    clearTimeout(this.searchTimer);
    this.requestId++;
  }

  onKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      event.stopPropagation();
      this.searchRef.current?.focus();
      this.searchRef.current?.select();
    } else if (event.altKey && !event.ctrlKey && !event.metaKey && event.key === 'ArrowLeft') {
      if (this.state.currentView !== VIEWS.ALL) {
        event.preventDefault();
        event.stopPropagation();
        this.previous();
      }
    } else if (event.altKey && !event.ctrlKey && !event.metaKey && event.key === 'ArrowRight') {
      if (this.state.currentView !== VIEWS.ALL) {
        event.preventDefault();
        event.stopPropagation();
        this.next();
      }
    }
  };

  async loadVisits() {
    const requestId = ++this.requestId;
    const { currentView, date, repeatedVisits } = this.state;
    this.setState({ loading: true, error: false });
    try {
      const visits = currentView === VIEWS.ALL
        ? await HistoryApi.getAllVisits(repeatedVisits)
        : currentView === VIEWS.DAY
        ? await HistoryApi.getDayVisits(date, repeatedVisits)
        : currentView === VIEWS.WEEK
        ? await HistoryApi.getWeekVisits(date, repeatedVisits)
        : await HistoryApi.getMonthVisits(date, repeatedVisits);
      if (requestId === this.requestId) this.setState({ visits, loading: false });
    } catch (error) {
      console.error('Unable to load history', error);
      if (requestId === this.requestId) this.setState({ loading: false, error: true });
    }
  }

  toggleRepeatedVisits() {
    const repeatedVisits = !this.state.repeatedVisits;
    browser.storage.local.set({ repeatedVisits });
    this.setState({ repeatedVisits }, () => this.loadVisits());
  }

  setView(currentView) {
    browser.storage.local.set({ last_visited: currentView });
    this.setState({ currentView, date: Moment() }, () => this.loadVisits());
  }

  previous() {
    const { currentView, date } = this.state;
    if (currentView === VIEWS.ALL) return;
    this.setState({ date: date.clone().subtract(1, VIEW_UNITS[currentView]) }, () => this.loadVisits());
  }

  next() {
    const { currentView, date } = this.state;
    if (currentView === VIEWS.ALL) return;
    this.setState({ date: date.clone().add(1, VIEW_UNITS[currentView]) }, () => this.loadVisits());
  }

  viewDay(targetDate) {
    browser.storage.local.set({ last_visited: VIEWS.DAY });
    this.setState({ currentView: VIEWS.DAY, date: targetDate.clone() }, () => this.loadVisits());
  }

  getFilteredVisits() {
    const { search, visits } = this.state;
    if (this.filteredCache && this.filteredCache.search === search && this.filteredCache.visits === visits) {
      return this.filteredCache.result;
    }
    if (!search.trim()) {
      this.filteredCache = { search, visits, result: visits };
      return visits;
    }

    const words = search.match(/\\?.|^$/g).reduce((acc, character) => {
      if (character === '"') acc.quoted = !acc.quoted;
      else if (!acc.quoted && character === ' ') acc.words.push('');
      else acc.words[acc.words.length - 1] += character.replace(/\\(.)/, '$1');
      return acc;
    }, { words: [''], quoted: false }).words;
    const hosts = words.filter(word => word.startsWith('site:')).map(word => word.slice(5).toUpperCase());
    const terms = words.filter(word => !word.startsWith('site:')).map(word => word.toUpperCase());
    const result = visits.map(day => day.filter(visit => {
      const url = (visit.url || '').toUpperCase();
      const title = (visit.title || '').toUpperCase();
      if (!terms.every(term => url.includes(term) || title.includes(term))) return false;
      if (!hosts.length) return true;
      try { return hosts.some(host => new URL(visit.url).hostname.toUpperCase().endsWith(host)); }
      catch (_) { return false; }
    }));
    this.filteredCache = { search, visits, result };
    return result;
  }

  onInputChange = (event) => {
    const searchInput = event.target.value;
    this.setState({ searchInput });
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.setState({ search: searchInput }), 180);
  };

  clearSearch = () => {
    clearTimeout(this.searchTimer);
    this.setState({ search: '', searchInput: '' });
    this.searchRef.current?.focus();
  };

  render() {
    const { currentView, date, loading, searchInput, repeatedVisits, visits, error } = this.state;
    const filteredVisits = loading ? [] : this.getFilteredVisits();
    const allVisits = visits[0] || [];
    const first = allVisits[allVisits.length - 1];
    const last = allVisits[0];
    const locale = window.ihatereactngbetterhistoryregion;
    const selectedDate = currentView === VIEWS.ALL
      ? first && last
        ? `${new Date(first.lastVisitTime).toLocaleDateString(locale)} – ${new Date(last.lastVisitTime).toLocaleDateString(locale)}`
        : getMessage('viewAll')
      : currentView === VIEWS.DAY
      ? HistoryApi.formatDayHeader(date)
      : currentView === VIEWS.WEEK
      ? HistoryApi.formatWeekHeader(date)
      : HistoryApi.formatMonthHeader(date);

    return (
      <div className="container">
        <div className="toolbar">
          <div className="toolbar-navigation">
            <button className="ghost-button" title={getMessage('previous')} disabled={currentView === VIEWS.ALL} onClick={() => this.previous()}><Icon default="back" /></button>
            <button className="ghost-button" title={getMessage('next')} disabled={currentView === VIEWS.ALL} onClick={() => this.next()}><Icon default="forward" /></button>
            <button className="ghost-button" title={getMessage(repeatedVisits ? 'hideRepeatedVisits' : 'showRepeatedVisits')} onClick={() => this.toggleRepeatedVisits()}>
              <Icon default={repeatedVisits ? 'multiple' : 'multiple-disabled'} />
            </button>
          </div>
          <h1>{selectedDate}</h1>
          <div className="search-wrapper">
            <input ref={this.searchRef} className="default-input search-input" type="text" value={searchInput} onChange={this.onInputChange} placeholder={getMessage('searchPlaceholder')} />
            <button className={`search-button search-button--cancel${searchInput ? '' : ' hidden'}`} onClick={this.clearSearch} title={getMessage('clearSearch')} />
          </div>
          <div className="view-buttons">
            {Object.entries(VIEWS).map(([name, view]) => (
              <button key={name} className="default-button view-button" aria-pressed={currentView === view} onClick={() => this.setView(view)}>
                {getMessage(`view${name.charAt(0)}${name.slice(1).toLowerCase()}`)}
              </button>
            ))}
          </div>
        </div>
        {loading ? <div className="spinner" />
          : error ? <div>{getMessage('somethingWentWrong')}</div>
          : currentView === VIEWS.ALL ? <DayView visits={filteredVisits} showDate />
          : currentView === VIEWS.DAY ? <DayView visits={filteredVisits} />
          : currentView === VIEWS.WEEK ? <WeekView date={date} visits={filteredVisits} viewDay={this.viewDay.bind(this)} />
          : <MonthView date={date} visits={filteredVisits} viewDay={this.viewDay.bind(this)} />}
      </div>
    );
  }
}

export default App;
