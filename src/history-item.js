import Icon from './icon';
import React from 'react';
import getMessage from './i18n';

const getTitle = visit => visit.title || visit.url;
const locale = () => window.ihatereactngbetterhistoryregion;

function openTabs(urls) {
  if (urls.length > 5 && !confirm(getMessage('openTabsConfirm', String(urls.length)))) return;
  urls.forEach(url => browser.tabs.create({ url }));
}

class History extends React.Component {
  constructor(props) {
    super(props);
    this.state = { visible: 500 };
    this.sentinel = React.createRef();
  }

  componentDidMount() {
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) this.showMore();
    }, { rootMargin: '300px' });
    if (this.sentinel.current) this.observer.observe(this.sentinel.current);
  }

  componentDidUpdate(previous) {
    if (previous.visits !== this.props.visits) this.setState({ visible: 500 });
  }

  componentWillUnmount() {
    this.observer?.disconnect();
  }

  showMore = () => this.setState(({ visible }) => ({ visible: Math.min(visible + 500, this.props.visits.length) }));

  render() {
    const { visits, day = false, showDate = false } = this.props;
    const visible = Math.min(this.state.visible, visits.length);
    return (
      <div>
        <a className="openNewTab" title={getMessage('openAllLinksTitle', String(visits.length))} href="#" onClick={event => {
          event.preventDefault();
          openTabs(visits.map(visit => visit.url));
        }}>{getMessage('linksCount', String(visits.length))}</a>
        <div>
          {visits.slice(0, visible).map((visit, index) => (
            <div className="history-item" key={`${visit.id || visit.url}-${visit.lastVisitTime}-${index}`}>
              {(day || showDate) && <span className="history-item-date">
                {showDate ? new Date(visit.lastVisitTime).toLocaleString(locale()) : new Date(visit.lastVisitTime).toLocaleTimeString(locale())}
              </span>}
              <div className="history-item-icon"><Icon className="img-icon" default="globe" faviconUrl={visit.url} /></div>
              <a className="history-item-url ellipsis-text" href={visit.url} title={`${getMessage('lastVisit', new Date(visit.lastVisitTime).toLocaleString(locale()))}; ${getTitle(visit)}\n${visit.url}`} target="_blank" rel="noopener noreferrer">
                {getTitle(visit)}
              </a>
            </div>
          ))}
        </div>
        {visible < visits.length && <button className="load-more" ref={this.sentinel} onClick={this.showMore}>{getMessage('loadMore')}</button>}
      </div>
    );
  }
}

export { History };
